import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/server/auth";
import { db, transaction } from "@/lib/server/db";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { allowed } from "@/lib/server/access";

const text = z.string().trim().min(1).max(4000);
const note = z.string().trim().max(180);
const task = z.discriminatedUnion("action", [
  z.object({ action: z.literal("message"), body: text }),
  z.object({ action: z.literal("answer"), id: z.uuid(), answer: text }),
  z.object({ action: z.enum(["block", "unblock"]), id: z.uuid() }),
  z.object({
    action: z.literal("teacher"),
    login: z.string().regex(/^[a-zA-Z0-9_]{2,20}$/),
    email: z.email().max(254),
  }),
  z.object({
    action: z.literal("production"),
    id: z.uuid().optional(),
    company_id: z.uuid(),
    day: z.int().min(1).max(180),
    product: note.min(1),
    quantity: z.number().nonnegative().max(1e14).nullable(),
    unit: note,
    resource: note,
    funding: z.number().nonnegative().max(1e14).nullable(),
    partner_id: z.uuid().nullable(),
    relation: note,
  }),
]);
const reply = (data: object, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function handle(req: Request) {
  const user = (await getServerSession(authOptions))?.user;
  if (!user) return reply({}, 401);
  const admin = user.role === "admin";
  const sql = db();
  if (req.method === "GET") {
    const feedback = (
      await sql.query(
        `select f.id,f.created_at,f.body,f.answer,f.answered_at,u.login from portal_feedback f join users u on u.id=f.author where $1 or f.author=$2 order by f.created_at desc`,
        [admin, user.id],
      )
    ).rows;
    if (!admin) return reply({ feedback });
    const users = (
      await sql.query(
        "select id,login,email,role,blocked from users order by login",
      )
    ).rows;
    const companies = (
      await sql.query("select id,name from campus.companies order by name")
    ).rows;
    const production = (
      await sql.query(
        "select id,company_id,day,product,quantity,unit,resource,funding,partner_id,relation from campus.production order by day desc,product",
      )
    ).rows;
    return reply({ feedback, users, companies, production });
  }
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return reply({}, 415);
  const parsed = task.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({}, 400);
  const b = parsed.data;
  if (b.action === "message") {
    if (admin) return reply({}, 403);
    if (!(await allowed("feedback", user.id, 20))) return reply({}, 429);
    await sql.query("insert into portal_feedback(author,body) values($1,$2)", [
      user.id,
      b.body,
    ]);
    return reply({ ok: true });
  }
  if (!admin) return reply({}, 403);
  try {
    if (b.action === "answer") {
      const result = await sql.query(
        "update portal_feedback set answer=$1,answered_by=$2,answered_at=now() where id=$3 and answer is null",
        [b.answer, user.id, b.id],
      );
      if (!result.rowCount) return reply({}, 409);
    } else if (b.action === "production") {
      if (
        (b.quantity === null) !== !b.unit ||
        !!b.partner_id !== !!b.relation ||
        b.partner_id === b.company_id
      )
        return reply({}, 400);
      const params = [
        b.company_id,
        b.day,
        b.product,
        b.quantity,
        b.unit || null,
        b.resource || null,
        b.funding,
        b.partner_id,
        b.relation || null,
        user.id,
      ];
      const result = await transaction(async (c) => {
        await c.query(
          "select pg_advisory_xact_lock(hashtext('campus.catalog'))",
        );
        const { lockActiveTerms, refreshCurrentGroups } = await import(
          "@/lib/server/catalog-refresh"
        );
        const active = await lockActiveTerms(c);
        const result = b.id
          ? await c.query(
              "update campus.production set company_id=$1,day=$2,product=$3,quantity=$4,unit=$5,resource=$6,funding=$7,partner_id=$8,relation=$9,author=$10 where id=$11",
              [...params, b.id],
            )
          : await c.query(
              "insert into campus.production(company_id,day,product,quantity,unit,resource,funding,partner_id,relation,author) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
              params,
            );
        if (result.rowCount) await refreshCurrentGroups(c, active);
        return result;
      });
      if (!result.rowCount) return reply({}, 404);
    } else {
      const args =
        b.action === "teacher"
          ? [
              null,
              b.login,
              b.email,
              await hash(randomBytes(36).toString("hex"), 12),
            ]
          : [b.id, null, null, null];
      await sql.query("select portal_access($1,$2,$3,$4,$5,$6)", [
        user.id,
        b.action,
        ...args,
      ]);
    }
    return reply({ ok: true });
  } catch (e) {
    const code = (e as { code?: string }).code;
    return reply(
      {},
      code === "23505"
        ? 409
        : code === "42501"
          ? 403
          : code === "23503" || code === "23514"
            ? 400
            : 500,
    );
  }
}
export { handle as GET, handle as POST };
