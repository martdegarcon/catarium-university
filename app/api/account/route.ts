import { allowed, clearFailures } from "@/lib/server/access";
import { enroll, StudyError, today } from "@/lib/server/study";
import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import { hash } from "bcryptjs";
import { sendAccountMail, MailError, mailReady } from "@/lib/server/mail";
import { db, transaction } from "@/lib/server/db";
import { getDictionary } from "@/app/[lang]/dictionaries";
import {
  createRegisterSchema,
  createNewPasswordSchema,
  createResetPasswordSchema,
} from "@/processes/auth/lib/schemas/auth";

const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const reply = (status = 200) =>
  Response.json({ ok: status === 200 }, { status });

export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return reply(415);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return reply(400);
  const lang = body.locale === "zh" ? "zh" : body.locale === "en" ? "en" : "ru";
  const dict = await getDictionary(lang);
  try {
    if (body.action === "register" || body.action === "requestCode") {
      const parsed = createRegisterSchema(dict).safeParse(body);
      if (!parsed.success || Buffer.byteLength(parsed.data.password) > 72)
        return reply(400);
      const { login, password, email } = parsed.data;
      if (typeof body.code !== "string" || !/^[a-f0-9]{32}$/.test(body.code))
        return reply(422);
      const domains = (process.env.STUDENT_EMAIL_DOMAINS ?? "")
        .toLowerCase()
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      if (
        domains.length &&
        !domains.includes(email.split("@").pop()!.toLowerCase())
      )
        return reply(403);
      const secret = process.env.NEXTAUTH_SECRET;
      if (!secret) return reply(503);
      const challenge = digest(
        JSON.stringify([body.code, login, email.toLowerCase()]),
      );
      const proof = (pin: string) =>
        createHmac("sha256", secret)
          .update("registration/" + challenge + "/" + pin)
          .digest("hex");
      if (body.action === "requestCode") {
        if (!mailReady()) return reply(503);
        if (
          !(await allowed("register-login", login, 5)) ||
          !(await allowed("register-to", email, 5))
        )
          return reply(429);
        const available = await db().query(
          `select g.name from study_groups g join study_terms t on g.term=t.id where g.invite_code=$1 and t.ends>=${today}`,
          [body.code],
        );
        if (!available.rowCount) return reply(422);
        if (
          (
            await db().query(
              "select 1 from users where login=$1 or lower(email)=$2",
              [login, email.toLowerCase()],
            )
          ).rowCount
        )
          return reply(409);
        const pin = String(randomInt(1000000)).padStart(6, "0");
        await transaction(async (c) => {
          await c.query(
            "delete from registration_codes where expires_at<=now()",
          );
          await c.query(
            "insert into registration_codes(challenge,proof,expires_at) values($1,$2,now()+interval '10 minutes') on conflict(challenge) do update set proof=excluded.proof,expires_at=excluded.expires_at",
            [challenge, proof(pin)],
          );
          await sendAccountMail(email, lang, "registration", pin);
        });
        return Response.json({ ok: true, group: available.rows[0].name });
      }
      if (typeof body.pin !== "string" || !/^\d{6}$/.test(body.pin))
        return reply(400);
      if (!(await allowed("register-pin", challenge, 8))) return reply(429);
      return await transaction(async (c) => {
        const verified = await c.query(
          "delete from registration_codes where challenge=$1 and proof=$2 and expires_at>now() returning challenge",
          [challenge, proof(body.pin)],
        );
        if (!verified.rowCount) return reply(410);
        const encoded = await hash(password, 12);
        const result = await c.query(
          "insert into users(login,email,password_hash,language) values ($1,$2,$3,$4) on conflict do nothing returning id",
          [login, email.toLowerCase(), encoded, lang],
        );
        if (!result.rowCount) return reply(409);
        const variant = await enroll(c, result.rows[0].id, body.code);
        return Response.json({ ok: true, variant });
      });
    }
    if (body.action === "forgot") {
      const parsed = createResetPasswordSchema(dict).safeParse(body);
      if (!parsed.success) return reply(400);
      if (!(await allowed("forgot", parsed.data.login, 3))) return reply();
      const { NEXTAUTH_URL } = process.env;
      if (!mailReady() || !NEXTAUTH_URL) return reply(503);
      const {
        rows: [user],
      } = await db().query(
        "select id,email from users where login=$1 and not blocked",
        [parsed.data.login],
      );
      if (!user?.email) return reply();
      const token = randomBytes(32).toString("hex");
      const url = new URL("/" + lang + "/reset-password", NEXTAUTH_URL);
      url.hash = "token=" + token;
      await transaction(async (c) => {
        const locked = await c.query(
          "select id from users where id=$1 and email=$2 and not blocked for update",
          [user.id, user.email],
        );
        if (!locked.rowCount) return;
        await c.query("delete from password_reset_tokens where user_id=$1", [
          user.id,
        ]);
        await c.query(
          "insert into password_reset_tokens(user_id,token,expires_at) values($1,$2,now()+interval '30 minutes')",
          [user.id, digest(token)],
        );
        await sendAccountMail(user.email, lang, "reset", url.href);
      });
      return reply();
    }
    if (typeof body.token !== "string" || !/^[0-9a-f]{64}$/.test(body.token))
      return reply(400);
    const key = digest(body.token);
    if (body.action === "check") {
      const result = await db().query(
        "select 1 from password_reset_tokens where token=$1 and expires_at>now()",
        [key],
      );
      return reply(result.rowCount ? 200 : 400);
    }
    if (body.action === "reset") {
      const parsed = createNewPasswordSchema(dict).safeParse(body);
      if (!parsed.success || Buffer.byteLength(parsed.data.password) > 72)
        return reply(400);
      const valid = await db().query(
        "select 1 from password_reset_tokens where token=$1 and expires_at>now()",
        [key],
      );
      if (!valid.rowCount) return reply(400);
      const result = await db().query(
        "WITH consumed AS (DELETE FROM password_reset_tokens WHERE token=$1 AND expires_at>now() RETURNING user_id) UPDATE users SET password_hash=$2 FROM consumed WHERE id=consumed.user_id AND NOT blocked RETURNING login",
        [key, await hash(parsed.data.password, 12)],
      );
      if (result.rowCount) await clearFailures(result.rows[0].login);
      return reply(result.rowCount ? 200 : 400);
    }
    return reply(400);
  } catch (error) {
    if (error instanceof MailError) return reply(503);
    if (error instanceof StudyError) return reply(error.status);
    return reply(500);
  }
}
