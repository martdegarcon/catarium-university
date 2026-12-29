import { Client } from "pg";
import { randomBytes, createHash } from "node:crypto";
import { hash } from "bcryptjs";
import { z } from "zod";
import assert from "node:assert/strict";
const lang = process.env.ACCOUNT_LOCALE || "ru";
assert(["ru", "en", "zh"].includes(lang), "Set ACCOUNT_LOCALE to ru, en or zh");
const [action, login, email] = process.argv.slice(2);
assert(
  [
    "admin",
    "teacher",
    "reset",
    "block",
    "unblock",
    "status",
    "cleanup",
  ].includes(action),
  "admin LOGIN EMAIL | teacher LOGIN EMAIL | reset LOGIN | block LOGIN | unblock LOGIN | status LOGIN | cleanup",
);
if (action !== "cleanup")
  assert(/^[a-zA-Z0-9_]{2,20}$/.test(login ?? ""), "Invalid login");
assert(process.env.OPERATOR_DATABASE_URL, "Missing OPERATOR_DATABASE_URL");
const c = new Client({ connectionString: process.env.OPERATOR_DATABASE_URL });
await c.connect();
try {
  await c.query("BEGIN");
  await c.query("SET LOCAL ROLE catarium_operator");
  if (action === "cleanup") {
    await c.query("delete from password_reset_tokens where expires_at<=now()");
    await c.query("delete from auth_limits where expires_at<=now()");
  } else {
    if (action === "admin" || action === "teacher") {
      assert(z.email().safeParse(email).success, "Invalid email");
      await c.query(
        "insert into users(login,email,role,password_hash) values($1,$2,$4,$3)",
        [
          login,
          email.toLowerCase(),
          await hash(randomBytes(36).toString("hex"), 12),
          action,
        ],
      );
    }
    const {
      rows: [user],
    } = await c.query(
      "select id,login,email,role,blocked from users where login=$1 for update",
      [login],
    );
    assert(user, "Unknown account");
    let link;
    if (action === "status") console.log(user);
    else {
      await c.query("delete from password_reset_tokens where user_id=$1", [
        user.id,
      ]);
      if (action === "admin" || action === "teacher" || action === "reset") {
        assert(!user.blocked, "Account blocked");
        const url = new URL(
          "/" + lang + "/reset-password",
          process.env.NEXTAUTH_URL,
        );
        assert(
          url.protocol === "https:" ||
            ["localhost", "127.0.0.1"].includes(url.hostname),
          "Use https",
        );
        const token = randomBytes(32).toString("hex");
        await c.query(
          "insert into password_reset_tokens(user_id,token,expires_at) values ($1,$2,now()+interval '30 minutes')",
          [user.id, createHash("sha256").update(token).digest("hex")],
        );
        url.hash = "token=" + token;
        link = url.href;
      } else {
        await c.query("update users set blocked=$1 where id=$2", [
          action === "block",
          user.id,
        ]);
      }
      await c.query("insert into access_log(subject,action) values($1,$2)", [
        user.id,
        action,
      ]);
    }
    await c.query("COMMIT");
    if (link) console.log(link);
    else if (action !== "status") console.log(action, "OK");
  }
  if (action === "cleanup") await c.query("COMMIT");
} catch (e) {
  await c.query("ROLLBACK");
  console.error("Access operation failed:", e.code ?? e.message);
  process.exitCode = 1;
} finally {
  await c.end();
}
