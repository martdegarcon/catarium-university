import assert from "node:assert/strict";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  statSync,
  rmSync,
  chmodSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { parseEnv } from "node:util";
import { randomBytes } from "node:crypto";
const folder = mkdtempSync(join(tmpdir(), "catarium-config-"));
try {
  const input = join(folder, "input"),
    target = join(folder, "app.env");
  const secret =
    randomBytes(12).toString("hex") + " # " + randomBytes(6).toString("hex");
  const example =
    "NEXTAUTH_URL=https://class.campus.test\nDATABASE_URL=postgresql://catarium_app@localhost/school\nSTUDENT_EMAIL_DOMAINS=Campus.Test, Students.Campus.Test\nSMTP_HOST=mail.campus.test\nSMTP_PORT=587\nSMTP_FROM=course@campus.test\nSMTP_USER=mailer\nSMTP_PASSWORD='" +
    secret +
    "'\n";
  const run = (success, ...args) => {
    const res = spawnSync(process.execPath, ["deploy/configure.mjs", ...args], {
      encoding: "utf8",
    });
    assert(!(res.stdout + res.stderr).includes(secret));
    assert.equal(res.status, success ? 0 : 1);
  };
  writeFileSync(input, example, { mode: 0o600 });
  run(true, "--new", input, target);
  const raw = readFileSync(target, "utf8"),
    env = parseEnv(raw);
  assert.equal(statSync(target).mode & 0o777, 0o600);
  assert.equal(env.SMTP_PASSWORD, secret);
  assert.equal(env.NEXTAUTH_SECRET.length, 64);
  assert.equal(env.STUDENT_EMAIL_DOMAINS, "campus.test,students.campus.test");
  run(true, "--check", target);
  run(false, "--new", input, target);
  assert.equal(readFileSync(target, "utf8"), raw);
  for (const bad of [
    raw + "SMTP_PORT=465",
    raw + "SEED_DATABASE_URL=x",
    raw.replace("https://", "http://"),
    raw.replace("catarium_app", "postgres"),
    raw.replace("SMTP_PORT='587'", "SMTP_PORT='0'"),
    raw.replace("mailer", ""),
    raw.replace("mail.campus.test", "mail.campus.example"),
  ]) {
    writeFileSync(input, bad);
    run(false, "--check", input);
  }
  chmodSync(target, 0o644);
  run(false, "--check", target);
  console.log(
    "Configuration OK: private output, no replacement, no secret in logs, negative cases rejected",
  );
} finally {
  rmSync(folder, { recursive: true, force: true });
}
