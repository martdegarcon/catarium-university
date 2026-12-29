// pnpm exec jiti scripts/check-builder.ts
import assert from "node:assert/strict";
import { Pool } from "pg";
import { mixedDefinition } from "../lib/homework-builder";
import { prepare } from "../lib/server/mixed";
import { compile } from "../lib/server/builder";
import { columns, project } from "../lib/server/builder-data";
import {
  definition,
  type Definition,
  type Metric,
} from "../lib/homework-builder";
import { generator } from "../lib/server/variants.mjs";
import { variantPeople } from "../lib/server/tasks";
import { snapshot, type Country } from "../lib/server/politics-snapshot";

const metric = (op: Metric["op"], field = "Число детей"): Metric => ({
  op,
  field,
  base: [],
  target: [],
});
const women = { field: "Пол", op: "eq", value: "Женский" } as const;
const married = { field: "В браке", op: "eq", value: "Да" } as const;
const share = { ...metric("share", ""), base: [women], target: [married] };
const d: Definition = {
  version: 1,
  source: "people",
  title: "Проверка",
  prompt: "Анализ",
  controls: true,
  metrics: [
    share,
    metric("mean"),
    metric("median"),
    metric("sum"),
    metric("min"),
    metric("max"),
    metric("distinct", "Имущество"),
    {
      ...metric("count"),
      base: [{ field: "Имущество", op: "eq", value: "Квартира" }],
    },
  ],
};
assert(!definition.safeParse({ ...d, source: "users" }).success);
const sample = [
  {
    "Число детей": 1,
    Имущество: ["Дом", "Квартира"],
    Пол: "Мужской",
    "В браке": "Нет",
  },
  {
    "Число детей": 2,
    Имущество: ["Квартира"],
    Пол: "Мужской",
    "В браке": "Нет",
  },
];
const check = compile(d, columns(sample));
assert.deepEqual(check.compute(sample, []), [
  "н/д",
  1.5,
  1.5,
  3,
  1,
  2,
  2,
  2,
  0,
  0,
  0,
]);
assert.throws(() =>
  compile({ ...d, metrics: [metric("mean", "Имя")] }, columns(sample)),
);
assert.throws(() =>
  compile({ ...d, metrics: [share, share] }, columns(sample)),
);
async function main() {
  if (!process.env.DATABASE_URL) process.loadEnvFile(".env.local");
  const client = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    const country: Country =
      (
        await client.query(
          "select snapshot from study_terms order by id desc limit 1",
        )
      ).rows[0]?.snapshot ?? (await snapshot(client));
    const task = compile(
      d,
      columns(project(country, country.people, "people")),
    );
    const mixed = mixedDefinition.parse({
      version: 2,
      title: "Состав министерств",
      prompt: "Рассчитайте доли",
      controls: true,
      metrics: [
        {
          ...metric("distinct", "Имя"),
          source: "ministryMembers",
          base: [
            women,
            married,
            { field: "Министерство · Политиков", op: "gte", value: "1" },
          ],
        },
        { ...metric("count", ""), source: "people", base: [women, married] },
        { ...metric("sum", "Политиков"), source: "parties" },
        { ...metric("count", ""), source: "partyMembers" },
        {
          ...metric("count", ""),
          source: "people",
          base: [{ field: "Число детей", op: "gt", value: "500" }],
        },
      ],
      formulas: [
        { left: 0, right: 1, op: "percent" },
        { left: 0, right: 1, op: "difference" },
        { left: 2, right: 3, op: "sum" },
        { left: 2, right: 4, op: "ratio" },
      ],
    });
    assert(
      !mixedDefinition.safeParse({
        ...mixed,
        formulas: [{ left: 1, right: 8, op: "ratio" }],
      }).success,
    );
    const test = prepare(mixed, country, {});
    const combined = new Set<string>();
    const gen = generator(country.people),
      seen = new Set<string>(),
      answers = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const { changes, signature } = gen.next(String(i), seen);
      seen.add(signature);
      const people = variantPeople(country, changes);
      const result = task.compute(project(country, people, "people"), people);
      const women = people.filter((p) => p.gender === "Женский");
      assert.equal(
        result[0],
        Math.round(
          (10000 * women.filter((p) => p.is_married).length) / women.length,
        ) / 100,
      );
      assert.equal(
        result[3],
        people.reduce((sum, p) => sum + (p.children ?? 0), 0),
      );
      assert(result.every((v) => v === "н/д" || Number.isFinite(v)));
      const selected = women.filter((p) => p.is_married);
      const staff = selected.filter((p) =>
        p.ministries.some((m) => m.is_active),
      );
      const memberships = people.reduce(
        (n, p) => n + p.parties.filter((m) => m.is_active).length,
        0,
      );
      const key = test.compute(people);
      assert.deepEqual(key.slice(0, 9), [
        staff.length,
        selected.length,
        memberships,
        memberships,
        0,
        Math.round((10000 * staff.length) / selected.length) / 100,
        staff.length - selected.length,
        2 * memberships,
        "н/д",
      ]);
      combined.add(JSON.stringify(key));
      answers.add(JSON.stringify(result));
    }
    assert.equal(answers.size, 100);
    assert.equal(combined.size, 100);
    console.log(
      "Mixed: 100 variants, membership joins, unique people, 4 formulas OK",
    );
    console.log(
      "Builder OK: 8 metrics, 100 variants, empty groups, permissions on fields",
    );
  } finally {
    await client.end();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
