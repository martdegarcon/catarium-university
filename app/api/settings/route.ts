import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/server/auth";
import { allowed } from "@/lib/server/access";
import { db, transaction } from "@/lib/server/db";
import { hash, compare } from "bcryptjs";
import { getDictionary } from "@/app/[lang]/dictionaries";
import { createNewPasswordSchema } from "@/processes/auth/lib/schemas/auth";
export async function POST(req: Request) {
  const user = (await getServerSession(authOptions))?.user;
  const reply = (status: number) =>
    Response.json({ ok: status === 200 }, { status });
  if (!user) return reply(401);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return reply(415);
  const b = await req.json().catch(() => null);
  if (!["ru", "en", "zh"].includes(b?.locale)) return reply(400);
  if (b.action === "language") {
    await db().query("update users set language=$1 where id=$2", [
      b.locale,
      user.id,
    ]);
    return reply(200);
  }
  if (
    b.action !== "password" ||
    typeof b.current !== "string" ||
    Buffer.byteLength(b.current) > 72 ||
    !createNewPasswordSchema(await getDictionary(b.locale)).safeParse(b)
      .success ||
    Buffer.byteLength(b.password) > 72
  )
    return reply(400);
  if (!(await allowed("change-password", user.id, 10))) return reply(429);
  const {
    rows: [row],
  } = await db().query(
    "select password_hash from users where id=$1 and not blocked",
    [user.id],
  );
  if (!row || !(await compare(b.current, row.password_hash))) return reply(403);
  const encoded = await hash(b.password, 12);
  return transaction(async (c) => {
    const r = await c.query(
      "update users set password_hash=$1 where id=$2 and password_hash=$3 and not blocked",
      [encoded, user.id, row.password_hash],
    );
    if (!r.rowCount) return reply(409);
    await c.query("delete from password_reset_tokens where user_id=$1", [
      user.id,
    ]);
    return reply(200);
  });
}
