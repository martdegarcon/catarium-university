import assert from "node:assert/strict";
import { Client } from "pg";
import { snapshot } from "../lib/server/politics-snapshot.ts";
import { cabinet } from "../lib/server/personnel.ts";
import { generator } from "../lib/server/variants.mjs";
assert(process.env.DATABASE_URL);
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("begin read only");
  const { people } = await snapshot(c);
  const original = JSON.stringify(people);
  const { rows } = await c.query(
    "select day,ministry_name from campus.results where language='ru'",
  );
  function check(list) {
    const at = (worldDay) => cabinet(list, { personnelVersion: 1, worldDay });
    const final = at(180);
    assert.equal(final.history.length, 8);
    assert.equal(new Set(final.history.map((t) => t.ministryId)).size, 8);
    assert.equal(cabinet(list, { worldDay: 180 }).people, list);
    const isMinister = (p) =>
      p.government.some((g) => g.is_active && g.position.name === "Министр");
    for (const [i, t] of final.history.entries()) {
      assert(
        rows.some((r) => r.day === t.day && r.ministry_name === t.ministry),
      );
      const before = at(t.day - 1),
        after = at(t.day);
      assert.deepEqual(before.history, final.history.slice(0, i));
      assert.deepEqual(after.history, final.history.slice(0, i + 1));
      assert.equal(before.people.filter(isMinister).length, 8);
      assert.equal(
        after.people.filter((p) => p.government.some((g) => g.is_active))
          .length,
        10,
      );
      assert.equal(after.people.filter(isMinister).length, 8);
      for (const [p, appointed] of [
        [t.outgoing, false],
        [t.incoming, true],
      ]) {
        const prev = before.people.find((q) => q.uuid === p.uuid);
        const post = after.people.find((q) => q.uuid === p.uuid);
        assert.equal(isMinister(prev), !appointed);
        assert.equal(isMinister(post), appointed);
        const link = post.ministries.find(
          (m) => m.ministry_uuid === t.ministryId,
        );
        assert.equal(link.position.name, appointed ? "Министр" : "Сотрудник");
        assert.equal(link.position_uuid, link.position.uuid);
        assert.equal(post.name, p.name);
      }
    }
  }
  check(people);
  const variants = generator(people),
    seen = new Set();
  for (let i = 0; i < 100; i++) {
    const { signature, changes } = variants.next("personnel" + i, seen);
    seen.add(signature);
    const overrides = new Map(changes.map((p) => [p.uuid, p]));
    check(people.map((p) => overrides.get(p.uuid) ?? p));
  }
  assert.equal(JSON.stringify(people), original);
  console.log("OK 101 rosters x 8 changes, stable reference");
} finally {
  await c.end();
}
