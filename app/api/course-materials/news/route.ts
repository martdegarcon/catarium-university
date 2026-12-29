import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { transaction } from "@/lib/server/db";
import { sameOrigin } from "@/lib/server/release-http";
import { teacherNews } from "@/lib/server/group-news";
import {
  rowSchema,
  readNews,
  exampleNews,
  SheetIssue,
} from "@/lib/server/news-book";
import { boundedForm } from "@/lib/server/course-upload";
import { MaterialError } from "@/lib/server/course-revision";
import {
  maxArticles,
  numberLimit,
  suggestions,
  assignedDay,
} from "@/lib/news-import";

const command = z.object({
  revision: z.int().min(0),
  day: z.int().min(1).max(180),
  plan: z
    .object({
      rows: z.array(rowSchema).min(1).max(maxArticles),
      excluded: z.array(z.string().regex(/^\d{1,4}-\d{1,5}$/)).max(50000),
      percent: z.int().min(0).max(numberLimit),
      mode: z.enum(["all", "gradual"]),
      perDay: z.int().min(1).max(maxArticles),
      start: z.int().min(1).max(180),
      source: z.enum(["mixed", "own"]),
    })
    .nullable(),
});
const headers = { "Cache-Control": "private, no-store" };
const fail = (error: string, status = 422) =>
  Response.json({ error }, { status, headers });
export async function GET(req: Request) {
  const user = (await getServerSession(authOptions))?.user;
  if (user?.role !== "teacher") return fail("denied", 403);
  const group = new URL(req.url).searchParams.get("group");
  if (
    !z.uuid().safeParse(group).success ||
    !(await teacherNews(user.id, group!))
  )
    return fail("denied", 403);
  return new Response(
    await exampleNews(new URL(req.url).searchParams.get("locale") ?? "ru"),
    {
      headers: {
        ...headers,
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="news.xlsx"',
      },
    },
  );
}
export async function POST(req: Request) {
  const user = (await getServerSession(authOptions))?.user;
  const q = new URL(req.url).searchParams,
    group = q.get("group");
  if (
    user?.role !== "teacher" ||
    !sameOrigin(req) ||
    !group ||
    !z.uuid().safeParse(group).success
  )
    return fail("denied", 403);
  try {
    if (!(await teacherNews(user.id, group))) return fail("denied", 403);
    const form = await boundedForm(req);
    if (q.get("action") === "read") {
      const file = form.get("file");
      if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".xlsx"))
        return fail("file");
      const rows = await readNews(await file.arrayBuffer());
      if (
        JSON.stringify(rows).length > 2000000 ||
        rows.reduce((sum, r, i) => sum + suggestions(r, i).length, 0) > 50000
      )
        return fail("size", 413);
      return Response.json({ rows }, { headers });
    }
    if (q.get("action") !== "publish") return fail("invalid", 400);
    const parsed = command.safeParse(JSON.parse(String(form.get("command"))));
    if (!parsed.success) return fail("invalid", 400);
    const { plan, revision, day } = parsed.data;
    if (plan) {
      if (JSON.stringify(plan.rows).length > 2000000) return fail("size", 413);
      const ids = new Set(
        plan.rows.flatMap((r, i) => suggestions(r, i).map((h) => h.key)),
      );
      if (ids.size > 50000 || plan.excluded.some((key) => !ids.has(key)))
        return fail("invalid", 400);
    }
    return await transaction(async (c) => {
      const state = await teacherNews(user.id, group, c);
      if (!state) return fail("denied", 403);
      if (state.revision !== revision || state.day !== day)
        return fail("changed", 409);
      if (
        plan &&
        (assignedDay(plan, plan.rows.length - 1) > state.last ||
          (plan.mode === "all" && plan.start !== day))
      )
        return fail("schedule");
      const { archiveLegacyWork, refreshReleasedWork } = await import(
        "@/lib/server/homework-release"
      );
      await archiveLegacyWork(c, group);
      const saved = plan ? { ...plan, origin: state.origin } : null;
      await c.query(
        "insert into group_news_edition(group_id,teacher_id,revision,plan) values ($1,$2,$3,$4)",
        [group, user.id, revision + 1, saved ? JSON.stringify(saved) : null],
      );
      await refreshReleasedWork(c, group);
      return Response.json({ revision: revision + 1 }, { headers });
    });
  } catch (err) {
    if (err instanceof SheetIssue) return fail(err.message);
    if (err instanceof MaterialError)
      return fail(err.status === 413 ? "size" : "file", err.status);
    if (err instanceof SyntaxError) return fail("invalid", 400);
    return fail("unavailable", 503);
  }
}
