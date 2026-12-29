// Run with Node 24 against the reconstructed reference dataset. No database writes.
import { Client } from "pg";
import assert from "node:assert/strict";
import { bank, variantPeople } from "../lib/server/tasks.ts";
import { generator } from "../lib/server/variants.mjs";
import { snapshot } from "../lib/server/politics-snapshot.ts";
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("begin read only");
  const country = await snapshot(c);
  const gen = generator(country.people),
    seen = new Set();
  const results = bank.map(() => new Set());
  for (let i = 0; i < 100; i++) {
    const { changes, signature } = gen.next(String(i), seen);
    seen.add(signature);
    const people = variantPeople(country, changes);
    bank.forEach((t, index) => {
      const expected = t.compute(people);
      assert.equal(
        t.spec.fields.length,
        t.spec.id === "property-v2" ? 10 : 12,
        t.spec.id,
      );
      assert.equal(expected.length, t.spec.fields.length, t.spec.id);
      assert(expected.every(Number.isFinite));
      results[index].add(JSON.stringify(expected));
    });
  }
  results.forEach((set, i) => {
    assert.equal(set.size, 100, bank[i].spec.title);
    console.log(bank[i].spec.title, set.size);
  });
} finally {
  await c.end();
}
