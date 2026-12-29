import { Client, escapeIdentifier as quote } from "pg";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  build,
  parties,
  ministries,
  subjects,
  property,
  universities,
} from "./roster.mjs";
const roster = build(),
  tables = Object.keys(roster);
const mode = process.argv[2] ?? "check";
assert(["check", "install", "rollback", "verify"].includes(mode));
const db = new Client(
  process.env.SEED_DATABASE_URL
    ? { connectionString: process.env.SEED_DATABASE_URL }
    : {
        host: "127.0.0.1",
        port: 55432,
        user: "postgres",
        database: "catarium",
        password: readFileSync(".local-pg/password", "utf8").trim(),
      },
);
const query = async (sql, args) => (await db.query(sql, args)).rows;
async function move(from, to) {
  await query("CREATE SCHEMA " + quote(to));
  for (const t of tables)
    await query(
      "ALTER TABLE " +
        quote(from) +
        "." +
        quote(t) +
        " SET SCHEMA " +
        quote(to),
    );
}
async function verify() {
  for (const [t, expected] of Object.entries(roster)) {
    const actual = await query(
      "SELECT " +
        Object.keys(expected[0])
          .map((k) => (k === "birthday" ? "birthday::text" : quote(k)))
          .join(",") +
        " FROM " +
        quote(t),
    );
    const sort = (a, b) => a.uuid.localeCompare(b.uuid);
    assert.deepEqual(actual.sort(sort), [...expected].sort(sort), t);
  }
  for (const [t, groups] of [
    ["political_party", parties],
    ["ministry", ministries],
  ]) {
    const rows =
      await query(`select a.name, g.name='Мужской' as male, p.is_married,p.children, r.name='Катарий' as local,p.military_service,
   extract(year from age(date '2026-12-17',p.birthday))::int as age,p.degree_field,p.property_types,
   exists(select 1 from politician_education e where e.politician_uuid=p.uuid and e.sequence_number=2) as second
   from ${t} a join ${t}_member m on m.${t}_uuid=a.uuid join politician p on p.uuid=m.politician_uuid
   join dataset_gender g on g.uuid=p.gender_uuid join dataset_province r on r.uuid=p.province_uuid where m.is_active`);
    for (const [name, ...totals] of groups) {
      const group = rows.filter((r) => r.name === name),
        count = (f) => group.filter(f).length;
      const values = [
        group.length,
        count((p) => p.male),
        count((p) => p.is_married),
        ...[1, 2, 3, 0].map((n) => count((p) => p.children === n)),
        count((p) => p.local),
        count((p) => p.military_service),
        ...[
          [25, 30],
          [31, 39],
          [40, 49],
          [50, 65],
        ].map(([lo, hi]) => count((p) => p.age >= lo && p.age <= hi)),
        count((p) => p.second),
        count((p) => p.degree_field),
        ...subjects.map((s) => count((p) => p.degree_field === s)),
        ...property.map((s) => count((p) => p.property_types.includes(s))),
      ];
      assert.deepEqual(values, totals, name);
    }
  }
  const stats =
    await query(`select a.name as party,u.name as school,e.sequence_number as seq,count(*)::int as n
 from politician_education e join dataset_university u on u.uuid=e.university_uuid
 join political_party_member m on m.politician_uuid=e.politician_uuid join political_party a on a.uuid=m.political_party_uuid group by 1,2,3`);
  for (const [j, r] of universities.entries())
    for (let k = 1; k <= 10; k++) {
      assert.equal(
        stats.find(
          (s) =>
            s.party === parties[(k - 1) % 5][0] &&
            s.school === roster.dataset_university[j].name &&
            s.seq === (k <= 5 ? 1 : 2),
        )?.n ?? 0,
        r[k],
      );
    }
  console.log(
    "Verified 361 people, 5 parties, 8 ministries, 579 education records, 13 × 26 group totals and 380 university counts.",
  );
}
await db.connect();
try {
  await query("BEGIN");
  await query("SET LOCAL lock_timeout='5s'");
  if (mode === "rollback") {
    await move("public", "catarium_361_saved");
    for (const t of tables)
      await query(
        "ALTER TABLE catarium_legacy_200." + quote(t) + " SET SCHEMA public",
      );
  } else if (mode === "verify") await verify();
  else {
    const [{ n }] = await query(
      "select count(*)::int as n from public.politician",
    );
    assert([0, 200].includes(n), "Unexpected source roster");
    const fks = await query(
      "select conrelid::regclass::text as t, conname,pg_get_constraintdef(oid) as def from pg_constraint where contype='f' and conrelid::regclass::text=any($1)",
      [tables],
    );
    assert.equal(fks.length, 12);
    await query("CREATE SCHEMA catarium_stage");
    for (const t of tables)
      await query(
        `CREATE TABLE catarium_stage.${t} (LIKE public.${t} INCLUDING ALL)`,
      );
    await query("SET LOCAL search_path=catarium_stage,pg_catalog");
    await query(`ALTER TABLE politician ADD COLUMN source_row integer UNIQUE, ADD COLUMN degree_field text, ADD COLUMN property_types text[], ADD UNIQUE(name), ADD UNIQUE(avatar_path);
  ALTER TABLE political_party ADD UNIQUE(name);
  ALTER TABLE political_party_member ADD UNIQUE(politician_uuid);
  ALTER TABLE ministry_member ADD UNIQUE(ministry_uuid,politician_uuid);
  ALTER TABLE politician_education ADD UNIQUE(politician_uuid,sequence_number)`);
    for (const { t, conname, def } of fks)
      await query(
        `ALTER TABLE ${quote(t)} ADD CONSTRAINT ${quote(conname)} ${def}`,
      );
    for (const [t, records] of Object.entries(roster)) {
      const keys = Object.keys(records[0]).map(quote).join(",");
      await query(
        `INSERT INTO ${t}(${keys}) SELECT ${keys} FROM json_populate_recordset(null::${t},$1::json)`,
        [JSON.stringify(records)],
      );
      await query(`GRANT SELECT ON ${t} TO catarium_app`);
    }
    await verify();
    if (mode === "install") {
      await move("public", "catarium_legacy_200");
      for (const t of tables)
        await query(
          "ALTER TABLE catarium_stage." + quote(t) + " SET SCHEMA public",
        );
      await query("DROP SCHEMA catarium_stage");
      await query("SET LOCAL search_path=public,pg_catalog");
      await verify();
    }
  }
  await query(mode === "check" ? "ROLLBACK" : "COMMIT");
  console.log(mode, "OK");
} catch (e) {
  await query("ROLLBACK");
  throw e;
} finally {
  await db.end();
}
