import { Client } from "pg";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const connectionString = process.env.SEED_DATABASE_URL;
assert(connectionString, "SEED_DATABASE_URL must point to an empty database");
const c = new Client({ connectionString });
await c.connect();
try {
  assert.equal(
    (await c.query("select to_regclass('public.users') u")).rows[0].u,
    null,
    "New empty database only",
  );
  const role = (
    await c.query("select * from pg_roles where rolname='catarium_app'")
  ).rows[0];
  assert(
    role?.rolcanlogin &&
      !role.rolsuper &&
      !role.rolcreatedb &&
      !role.rolcreaterole,
    "Create restricted catarium_app first",
  );
  const run = (name) => c.query(readFileSync("db/" + name + ".sql", "utf8"));
  await run("001_public");
  await run("app-grants");
  execFileSync(process.execPath, ["db/catarium/install.mjs", "install"], {
    stdio: "inherit",
  });
  for (const s of ["002_study", "003_homework", "004_builder", "005_access"])
    await run(s);
  const data = JSON.parse(
    gunzipSync(readFileSync("deploy/teaching.json.gz")).toString(),
  );
  await c.query("BEGIN");
  for (const [t, n] of Object.entries({
    companies: 25,
    vacancies: 103,
    news: 30000,
    labor_market_news: 1200,
  })) {
    const r = await c.query(
      "insert into public." +
        t +
        " select * from json_populate_recordset(null::public." +
        t +
        ",$1::json)",
      [JSON.stringify(data[t])],
    );
    assert.equal(r.rowCount, n, t);
  }
  assert.equal(
    (await c.query("select count(*)::int n from users")).rows[0].n,
    0,
  );
  await c.query("COMMIT");
  execFileSync(process.execPath, ["db/world.mjs"], { stdio: "inherit" });
  console.log("Teaching database installed. No user accounts.");
} finally {
  await c.end();
}
