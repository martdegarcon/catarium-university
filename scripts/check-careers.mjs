// Node 24. No assignments are created. Generated variants exist only in memory.
import assert from "node:assert/strict";
import { Client } from "pg";
import { snapshot } from "../lib/server/politics-snapshot.ts";
import { careerV1 } from "../lib/server/career.ts";
import { generator } from "../lib/server/variants.mjs";
assert(process.env.DATABASE_URL);
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("begin read only");
  const { people } = await snapshot(c);
  assert.equal(people.length, 361);
  const original = JSON.stringify(people);
  let checked = 0;
  function check(p) {
    const career = careerV1(p);
    assert.deepEqual(career, careerV1(structuredClone(p)));
    assert.equal(career.version, 1);
    const { periods } = career;
    const born = Number(p.birthday.slice(0, 4));
    let next = born + 18;
    let index = 0;
    for (const item of periods) {
      assert.equal(item.from, next);
      assert(item.from <= item.to && item.to <= 2025);
      next = item.to + 1;
      if (item.kind === "study") {
        assert.equal(item.index, index++);
        assert.equal(item.to - item.from + 1, index === 1 ? 4 : 2);
      } else {
        assert.equal(index, p.education.length);
        assert(item.from >= born + 22);
        if (item.kind === "service") assert.equal(p.military_service, true);
        else assert(item.sector);
      }
    }
    assert.equal(next, 2026);
    assert.equal(index, p.education.length);
    assert(periods.some((i) => i.kind === "analyst"));
    checked++;
  }
  people.forEach(check);
  const variants = generator(people);
  const seen = new Set();
  for (let i = 1; i <= 100; i++) {
    const { changes, signature } = variants.next("career-check-" + i, seen);
    seen.add(signature);
    const byId = new Map(changes.map((p) => [p.uuid, p]));
    for (const person of people) check(byId.get(person.uuid) ?? person);
  }
  assert.equal(seen.size, 100);
  assert.equal(JSON.stringify(people), original);
  for (const patch of [
    { birthday: null },
    { education: [] },
    { birthday: "2010-01-01" },
  ]) {
    assert.deepEqual(careerV1({ ...people[0], ...patch }).periods, []);
  }
  console.log({ variants: seen.size, checked });
} finally {
  await c.end();
}
