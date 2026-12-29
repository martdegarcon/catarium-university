import assert from "node:assert/strict";
import { Client } from "pg";

const env = process.env;
assert(
  !env.SEED_DATABASE_URL && !env.OPERATOR_DATABASE_URL,
  "Remove privileged database URLs",
);
assert(env.NEXTAUTH_SECRET?.length >= 32, "Set NEXTAUTH_SECRET");
const origin = new URL(env.NEXTAUTH_URL);
assert(
  origin.protocol === "https:" &&
    !origin.username &&
    !origin.password &&
    origin.pathname === "/" &&
    !origin.search &&
    !origin.hash,
  "Set NEXTAUTH_URL to the public HTTPS origin",
);
assert(env.DATABASE_URL, "Set DATABASE_URL");
const c = new Client({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 8000,
});
await c.connect();
try {
  const {
    rows: [r],
  } = await c.query(`
    select current_user='catarium_app' and not rolsuper and not rolcreatedb and not rolcreaterole
      and not pg_has_role(current_user,'catarium_operator','MEMBER')
      and not has_column_privilege('users','role','UPDATE') as restricted,
      (select count(*) from politician)>=361 and exists(select from course_record) as seeded
    from pg_roles where rolname=current_user`);
  assert(r?.restricted && r.seeded, "Check database role and installation");
  await c.query(
    "select 1 from scenario_template, course_binding, study_assignments, homework, campus.catalog_config, campus.catalog_asset, scenario_period, scenario_crises limit 0",
  );
  await c.query(
    "select current_input, data_version from homework_release, homework_attempts, group_news_edition, homework_data_edition limit 0",
  );
  console.log("Database and application configuration ready.");
} finally {
  await c.end();
}
