// DATABASE_URL for the local app role, pnpm exec jiti scripts/check-research.ts
import assert from "node:assert/strict";
import { db } from "../lib/server/db";
import { snapshot } from "../lib/server/politics-snapshot";
import { generator } from "../lib/server/variants.mjs";
import { variantPeople } from "../lib/server/tasks";
import { cabinet } from "../lib/server/personnel";
import { freeze, prepare, resolver } from "../lib/server/mixed";
import { tablesFor, type Mixed } from "../lib/homework-builder";

async function test() {
  const country = await snapshot(db());
  const definition: Mixed = {
    version: 2,
    title: "Исследование",
    prompt: "Сравните форматы",
    controls: false,
    metrics: [
      { source: "careers", op: "distinct", field: "Имя", base: [], target: [] },
      { source: "speeches", op: "count", field: "", base: [], target: [] },
      {
        source: "discussions",
        op: "distinct",
        field: "Протокол",
        base: [],
        target: [],
      },
      {
        source: "connections",
        op: "sum",
        field: "Встреч",
        base: [],
        target: [],
      },
      {
        source: "connections",
        op: "sum",
        field: "Письменных обменов",
        base: [],
        target: [],
      },
      {
        source: "transfers",
        op: "distinct",
        field: "Участники",
        base: [],
        target: [],
      },
      {
        source: "people",
        op: "count",
        field: "",
        base: [
          { field: "Должность в правительстве", op: "eq", value: "Министр" },
        ],
        target: [],
      },
    ],
    formulas: [{ left: 1, right: 2, op: "ratio" }],
  };
  const names = tablesFor(definition);
  const early = await freeze(names, 3);
  const get = resolver(country, country.people, early);
  assert.equal(get("speeches").length, 1);
  assert.equal(get("discussions").length, 0);
  assert.equal(get("transfers").length, 0);
  assert(
    get("connections").every(
      (row) => row.Встреч === 0 && row["Письменных обменов"] === 0,
    ),
  );
  const gen = generator(country.people);
  const seen = new Set<string>();
  for (const day of [8, 180]) {
    const stamp = { worldDay: day, personnelVersion: 1 };
    const reference = cabinet(country.people, stamp);
    const frozen = JSON.parse(JSON.stringify(await freeze(names, day)));
    const task = prepare(
      definition,
      { ...country, people: reference.people },
      frozen,
      reference.history,
    );
    const expected =
      day === 8 ? [361, 4, 2, 1, 1, 2, 8, 2] : [361, 90, 45, 30, 15, 16, 8, 2];
    assert.deepEqual(task.compute(reference.people), expected);
    const count = day === 8 ? 2 : 100;
    const start = Date.now();
    for (let i = 0; i < count; i++) {
      const { signature, changes } = gen.next("research" + day + "-" + i, seen);
      seen.add(signature);
      const { people, history } = cabinet(
        variantPeople(country, changes),
        stamp,
      );
      assert.deepEqual(task.compute(people, history), expected);
      if (i === 0) {
        const rows = resolver(country, people, frozen, history);
        for (const entry of rows("discussions")) {
          const pair = rows("connections").find((p) =>
            (p.Протоколы as string[]).includes(String(entry.Протокол)),
          );
          assert.deepEqual(
            new Set(pair?.Участники as string[]),
            new Set(entry.Участники as string[]),
          );
        }
        assert.equal(rows("transfers")[0].Назначение, history[0].incoming.name);
      }
    }
    console.log(day, count, "variants", Date.now() - start, "ms");
  }
}
test()
  .finally(() => db().end())
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
