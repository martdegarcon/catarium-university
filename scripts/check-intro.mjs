// Node 24. SQL cross-check and in-memory variant tests. No database writes.
import { Client } from "pg";
import assert from "node:assert/strict";
import { snapshot } from "../lib/server/politics-snapshot.ts";
import { introCases } from "../lib/server/intro.ts";
import { generator } from "../lib/server/variants.mjs";
import { variantPeople } from "../lib/server/tasks.ts";
assert(process.env.DATABASE_URL);
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("begin read only");
  const country = await snapshot(c);
  const { rows } = await c.query(`with base as (
 select p.uuid, p.children,p.is_married,p.military_service,prov.name region,extract(year from age(date '2026-12-17',p.birthday)) years,
 array(select a.name from political_party_member x join political_party a on a.uuid=x.political_party_uuid where x.politician_uuid=p.uuid and x.is_active) parties,
 array(select a.name from ministry_member x join ministry a on a.uuid=x.ministry_uuid where x.politician_uuid=p.uuid and x.is_active) ministries,
 (select count(*) from politician_education e where e.politician_uuid=p.uuid) degrees,
 (select count(*) from politician_education e join dataset_university u on u.uuid=e.university_uuid where e.politician_uuid=p.uuid and u.is_foreign) foreign_count
 from politician p join dataset_province prov on prov.uuid=p.province_uuid)
 select *,years::int as age,degrees::int as diplomas,foreign_count::int as abroad from base`);
  assert.equal(rows.length, 361);
  assert.equal(introCases.length, 13);
  const pct = (a, b) => Math.round((a * 10000) / b) / 100;
  const rankCases = [1, 2, 5, 6];
  for (const task of introCases) {
    const { spec } = task,
      n = spec.intro;
    const answers = task.compute(country.people, country);
    assert.equal(answers.length, spec.fields.length);
    assert(answers.length <= 24);
    assert.deepEqual(answers.slice(-3), [195, 257, 451]);
    if (rankCases.includes(n)) {
      const org = n === 1 || n === 6 ? "parties" : "ministries";
      const ratios = spec.fields
        .filter((f) => f.flag)
        .map((f) => {
          const name = f.label.split(" · ")[0];
          const group = rows.filter((r) => r[org].includes(name));
          assert(group.length > 0);
          return (
            group.filter((r) => (n >= 5 ? r.abroad === 2 : r.diplomas === 2))
              .length / group.length
          );
        });
      const best = (n === 6 ? Math.min : Math.max)(...ratios);
      ratios.forEach((ratio, i) => {
        assert.equal(answers[i * 2], Math.round(ratio * 10000) / 100);
        assert.equal(answers[i * 2 + 1], Number(ratio === best));
      });
      if (n >= 5)
        assert.equal(
          answers.at(-4),
          rows.filter((r) => r[org].length && r.abroad > 0).length,
        );
    } else {
      const sub = rows.filter((r) =>
        n === 3
          ? r.parties.includes(spec.party) && r.diplomas === 2
          : n === 4
            ? r.ministries.some((s) => s.includes("иностранных дел")) &&
              r.diplomas === 2
            : n === 7
              ? r.parties.length && r.is_married
              : n === 8
                ? r.parties.length && r.region === "Катарий"
                : r.ministries.length && r.region === "Риум",
      );
      const num = sub.filter((r) =>
        n === 3
          ? r.age > 40
          : n === 4
            ? r.age < 40
            : n === 7
              ? r.children === 0
              : n === 8
                ? r.children >= 2
                : r.military_service,
      ).length;
      assert.deepEqual(answers.slice(0, 3), [
        sub.length,
        num,
        pct(num, sub.length),
      ]);
    }
    console.log(spec.id, answers.slice(0, -3).join(" "));
  }
  const find = (n) => introCases.find((t) => t.spec.intro === n);
  const sample = structuredClone(
    country.people.find(
      (p) =>
        p.education.length === 2 &&
        p.parties[0].political_party.name === find(3).spec.party,
    ),
  );
  sample.birthday = "1986-12-17";
  assert.deepEqual(find(3).compute([sample], country).slice(0, 3), [1, 0, 0]);
  sample.education.forEach((e) => (e.university.is_foreign = true));
  assert.equal(find(6).compute([sample], country)[0], 100);
  sample.education[1].university.is_foreign = null;
  assert.equal(find(6).compute([sample], country)[0], 0);
  assert.equal(find(4).compute([], country)[2], "н/д");
  const gen = generator(country.people),
    seen = new Set(),
    sets = introCases.map(() => new Set());
  for (let i = 0; i < 100; i++) {
    const { changes, signature } = gen.next("intro" + i, seen);
    seen.add(signature);
    const people = variantPeople(country, changes);
    introCases.forEach((task, j) => {
      const answers = task.compute(people, country);
      assert.equal(answers.length, task.spec.fields.length);
      sets[j].add(JSON.stringify(answers));
    });
  }
  assert(sets.every((set) => set.size === 100));
  console.log("PASS 100 individual answer sets per case, including controls");
} finally {
  await c.end();
}
