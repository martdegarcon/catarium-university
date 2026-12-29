import assert from "node:assert/strict";
import { db } from "../lib/server/db";
import { generator } from "../lib/server/variants.mjs";
import { snapshot } from "../lib/server/politics-snapshot";
import { partySizes, variantPeople } from "../lib/server/tasks";
import { freeze, resolver } from "../lib/server/mixed";
import { localEdition, press } from "../lib/server/press";
import { offerV1 } from "../lib/server/market";

async function run() {
  const country = await snapshot(db());
  const frozen = await freeze(
    ["coverage", "speeches", "storyLinks", "vacancies"],
    10,
  );
  const archive = { ...frozen, worldVersion: undefined };
  const original = JSON.stringify([country, frozen]);
  const gen = generator(country.people),
    seen = new Set<string>(),
    counts = partySizes(country.people);
  const used = new Set<string>();
  const sets = Array.from({ length: 4 }, () => new Set<string>());
  const max = { profiles: 0, partyPct: 0, payPct: 0, backgroundPct: 0 };
  for (let v = 1; v <= 100; v++) {
    const a = gen.next("world-" + v, seen, used);
    assert.deepEqual(gen.next("world-" + v, seen, used), a);
    used.add(gen.partySignature(a.changes));
    seen.add(a.signature);
    const people = variantPeople(country, a.changes);
    assert(a.changes.length <= 18);
    max.profiles = Math.max(max.profiles, a.changes.length);
    for (const key of Object.keys(gen.base) as (keyof typeof gen.base)[])
      assert(
        Math.abs(gen.base[key] - a.answer[key]) * 100 <= 5 * gen.base[key],
      );
    const sizes = partySizes(people);
    const distribution = [...counts].map(([id, size]) => {
      const n = sizes.get(id)!;
      assert(Math.abs(n - size) * 100 <= size * 5);
      max.partyPct = Math.max(max.partyPct, (100 * Math.abs(n - size)) / size);
      return n;
    });
    assert(distribution.some((n, i) => n !== [...counts.values()][i]));
    const get = resolver(country, people, frozen, [], v);
    const old = resolver(country, people, archive, [], v);
    const jobs = get("vacancies"),
      legacy = old("vacancies");
    let switched = 0;
    for (const [i, b] of frozen.marketV1!.entries()) {
      const j = jobs[i];
      for (const [base, n] of [
        [b.salary_min, Number(j["Зарплата от"])],
        [b.salary_max, Number(j["Зарплата до"])],
      ]) {
        assert(Math.abs(n - base) * 100 <= base * 5);
        max.payPct = Math.max(max.payPct, (100 * Math.abs(n - base)) / base);
      }
      if (j.Занятость !== b.employment_type) switched++;
      assert.equal(legacy[i].Занятость, offerV1(b, v).employment_type);
    }
    assert.equal(switched, 4);
    const speeches = get("speeches");
    for (const s of speeches)
      assert(
        people
          .find((p) => p.name === s.Имя)
          ?.parties.some(
            (m) =>
              m.is_active &&
              m.political_party?.name === (s.Партия as string[])[0],
          ),
      );
    assert.deepEqual(
      old("speeches"),
      resolver(country, people, archive, [], 0)("speeches"),
    );
    const reports = get("coverage").filter(
      (r) => Number(r["ID новости"]) > 180,
    );
    let edited = 0;
    for (const base of press.filter((p) => p.day_number <= 10)) {
      const n = localEdition(base, v);
      assert.equal(
        reports.find((r) => r["ID новости"] === base.id)?.Текст,
        n.content,
      );
      assert(!("coverage" in n));
      if (n.content === base.content) continue;
      const before = Number(base.content.match(/\d+/)?.[0]),
        after = Number(n.content.match(/\d+/)?.[0]);
      assert(Math.abs(after - before) * 100 <= before * 5);
      max.backgroundPct = Math.max(
        max.backgroundPct,
        (100 * Math.abs(after - before)) / before,
      );
      edited++;
    }
    assert.equal(edited, 7);
    [
      distribution,
      speeches.map((s) => s.Имя),
      jobs.map((j) => j["Зарплата от"]),
      reports.map((r) => r.Текст),
    ].forEach((x, i) => sets[i].add(JSON.stringify(x)));
  }
  assert.equal(JSON.stringify([country, frozen]), original);
  assert.equal(seen.size, 100);
  assert.equal(used.size, 100);
  for (const set of sets) assert.equal(set.size, 100);
  console.log({ max, distinct: sets.map((s) => s.size) });
}
run().finally(() => db().end());
