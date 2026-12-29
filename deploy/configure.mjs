// Read a private Node env file without inheriting service secrets from the shell.
// Write only portable single-line values shared by Node --env-file and systemd.
import { randomBytes } from "node:crypto";
import {
  closeSync,
  constants,
  fstatSync,
  openSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { isAbsolute } from "node:path";
import { parseEnv } from "node:util";

function requireValid(ok, field) {
  if (!ok) throw new Error(field);
}
function readPrivate(path) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const st = fstatSync(fd);
    requireValid(
      st.isFile() && !(st.mode & 0o077) && st.size < 65536,
      "Use a private regular file (0600)",
    );
    const input = readFileSync(fd, "utf8");
    const fields = new Set();
    for (const line of input.split(/\r?\n/)) {
      const cleaned = line.trimStart();
      if (!cleaned || cleaned.startsWith("#")) continue;
      const key = cleaned.match(/^([A-Z_][A-Z_0-9]*)=/)?.[1];
      requireValid(
        key && !fields.has(key),
        "Invalid or repeated environment key",
      );
      fields.add(key);
    }
    const vars = parseEnv(input);
    requireValid(
      fields.size === Object.keys(vars).length,
      "Use one variable per line",
    );
    return vars;
  } finally {
    closeSync(fd);
  }
}
function parseUrl(value, name) {
  try {
    return new URL(value);
  } catch {
    throw new Error(name);
  }
}
function configuration(input, create) {
  const e = { ...input };
  const allowed = new Set([
    "NEXTAUTH_URL",
    "NEXTAUTH_SECRET",
    "DATABASE_URL",
    "STUDENT_EMAIL_DOMAINS",
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "SMTP_FROM",
    "NEXT_TELEMETRY_DISABLED",
    "CATARIUM_MEDIA_PREVIEW",
    "NODE_EXTRA_CA_CERTS",
  ]);
  requireValid(
    Object.keys(e).every((key) => allowed.has(key)),
    "Unexpected variable. Keep operator, installer and service settings separate",
  );
  if (create && !e.NEXTAUTH_SECRET)
    e.NEXTAUTH_SECRET = randomBytes(32).toString("hex");
  requireValid(e.NEXTAUTH_SECRET?.trim().length >= 32, "NEXTAUTH_SECRET");
  const site = parseUrl(e.NEXTAUTH_URL, "NEXTAUTH_URL");
  requireValid(
    site.protocol === "https:" &&
      site.pathname === "/" &&
      !site.username &&
      !site.password &&
      !site.search &&
      !site.hash,
    "NEXTAUTH_URL must be an HTTPS origin",
  );
  const db = parseUrl(e.DATABASE_URL, "DATABASE_URL");
  requireValid(
    ["postgres:", "postgresql:"].includes(db.protocol) &&
      db.username === "catarium_app" &&
      db.pathname.length > 1 &&
      !db.hash &&
      !db.searchParams.has("user"),
    "DATABASE_URL must use catarium_app and specify a database",
  );
  const domains = e.STUDENT_EMAIL_DOMAINS?.split(",").map((v) =>
    v.trim().toLowerCase(),
  );
  const host = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9-]+$/i;
  requireValid(
    domains?.length && domains.every((v) => host.test(v)),
    "STUDENT_EMAIL_DOMAINS",
  );
  e.STUDENT_EMAIL_DOMAINS = domains.join(",");
  requireValid(e.SMTP_HOST && !/[\s/]/.test(e.SMTP_HOST), "SMTP_HOST");
  requireValid(
    /^\d+$/.test(e.SMTP_PORT) && +e.SMTP_PORT > 0 && +e.SMTP_PORT <= 65535,
    "SMTP_PORT",
  );
  requireValid(
    Boolean(e.SMTP_USER) === Boolean(e.SMTP_PASSWORD),
    "Supply both SMTP_USER and SMTP_PASSWORD or leave both empty for an authorised relay",
  );
  requireValid(
    /^[^\s@<>]+@[^\s@<>]+$/.test(e.SMTP_FROM),
    "SMTP_FROM must be a mailbox address",
  );
  for (const key of [
    "DATABASE_URL",
    "NEXTAUTH_URL",
    "STUDENT_EMAIL_DOMAINS",
    "SMTP_HOST",
    "SMTP_FROM",
    "NEXTAUTH_SECRET",
  ])
    requireValid(
      !/CHANGE_ME|\.example\b/i.test(e[key]),
      "Replace the example value of " + key,
    );
  if (e.NODE_EXTRA_CA_CERTS)
    requireValid(
      isAbsolute(e.NODE_EXTRA_CA_CERTS),
      "NODE_EXTRA_CA_CERTS must be an absolute path",
    );
  if (e.CATARIUM_MEDIA_PREVIEW !== undefined)
    requireValid(
      /^[01]$/.test(e.CATARIUM_MEDIA_PREVIEW),
      "CATARIUM_MEDIA_PREVIEW",
    );
  for (const [key, v] of Object.entries(e))
    requireValid(!/[\n\r\0]/.test(v), "Use a single line for " + key);
  return e;
}
function encode(key, value) {
  const quote = !value.includes("'") ? "'" : !/["\\]/.test(value) ? '"' : null;
  requireValid(
    quote,
    "Use a value compatible with Node and systemd quoting for " + key,
  );
  const line = key + "=" + quote + value + quote + "\n";
  requireValid(parseEnv(line)[key] === value, "Cannot safely encode " + key);
  return line;
}
try {
  const [mode, source, dest, extra] = process.argv.slice(2);
  requireValid(
    source &&
      !extra &&
      ((mode === "--check" && !dest) || (mode === "--new" && dest)),
    "configure.mjs --check FILE | --new PRIVATE_INPUT NEW_FILE",
  );
  const vars = configuration(readPrivate(source), mode === "--new");
  if (mode === "--new") {
    const content = Object.entries(vars)
      .map(([key, v]) => encode(key, v))
      .join("");
    writeFileSync(dest, content, { flag: "wx", mode: 0o600 });
  }
  console.log(
    "Configuration syntax OK. Database, SMTP and delivery have not been tested.",
  );
} catch (error) {
  console.error("Configuration failed.", error.code ?? error.message);
  process.exitCode = 1;
}
