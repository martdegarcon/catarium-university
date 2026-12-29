// Read-only feasibility test. No accounts or assignments are created.
import assert from "node:assert/strict";
import { Client } from "pg";

import { generator } from "../lib/server/variants.mjs";
const db = new Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const { rows } = await db.query(`
    select p.uuid, p.name, p.source_name, p.source_row, p.degree_field, p.property_types, p.avatar_path, p.gender_uuid,
           g.name as gender, p.is_married, p.children, p.birthday::text,
           p.military_service, p.province_uuid,
           array(select to_jsonb(e)-'politician_uuid' from politician_education e
                 where e.politician_uuid=p.uuid order by e.sequence_number,e.uuid) as education,
           array(select to_jsonb(m)-'politician_uuid' from political_party_member m
                 where m.politician_uuid=p.uuid order by m.uuid) as parties,
           array(select to_jsonb(m)-'politician_uuid' from ministry_member m
                 where m.politician_uuid=p.uuid order by m.uuid) as ministries,
           array(select to_jsonb(m)-'politician_uuid' from government m
                 where m.politician_uuid=p.uuid order by m.uuid) as government,
           floor(extract(year from p.birthday)/10) as cohort
    from politician p join dataset_gender g on g.uuid=p.gender_uuid
    order by p.uuid`);
  const { next, base, fields } = generator(rows);
  const baseline = JSON.stringify(rows);
  const coverage = Object.fromEntries(fields.map((f) => [f, 0]));
  const seen = new Set(),
    answers = [],
    sizes = [];
  for (let i = 0; i < 120; i++) {
    const { changes, signature, answer } = next(String(i), seen);
    seen.add(signature);
    answers.push(answer);
    sizes.push(changes.length);
    for (const f of fields)
      if (
        changes.some(
          (p) =>
            JSON.stringify(p[f]) !==
            JSON.stringify(rows.find((r) => r.uuid === p.uuid)[f]),
        )
      )
        coverage[f]++;
  }
  assert.equal(seen.size, 120);
  assert.equal(answers.length, 120);
  assert.equal(JSON.stringify(rows), baseline);
  assert(Object.values(coverage).every((n) => n > 0));
  console.log({ coverage });
  console.table(
    Object.keys(base).map((k) => ({
      metric: k,
      base: base[k],
      min: Math.min(...answers.map((a) => a[k])),
      max: Math.max(...answers.map((a) => a[k])),
    })),
  );
  console.log({
    limitPercent: 5,
    distinctAnswers: seen.size,
    minChanged: Math.min(...sizes),
    maxChanged: Math.max(...sizes),
  });
} finally {
  await db.end();
}
