import { economyV1 } from "../lib/server/economy";
import assert from "node:assert/strict";
import { db } from "../lib/server/db";
import { freeze, resolver, prepare } from "../lib/server/mixed";
import { snapshot } from "../lib/server/politics-snapshot";
import { decisionV1 } from "../lib/server/legislation";
import { marketAt, offerV1, type Offer } from "../lib/server/market";
async function test() {
  const country = await snapshot(db());
  const jobs = (
    await db().query<Offer>(
      "select id,company_id,opens,closes,employment_type,salary_min::float8,salary_max::float8 from campus.vacancies order by id",
    )
  ).rows;
  const events = (
    await db().query(
      "select id,company_id from campus.news where language='ru' order by id",
    )
  ).rows;
  assert.equal(events.length, 180);
  for (const { id, company_id } of events) {
    const current = jobs.filter(
      (j) => j.company_id === company_id && j.opens <= id && id <= j.closes,
    );
    assert(current.length);
    assert.equal(
      current.some((j) => j.opens > 1),
      [2, 3].includes(id % 4),
    );
  }
  for (const story of [17, 20, 22, 35, 43]) {
    const vote = story * 4 + 2;
    const outcomes = new Set();
    for (let v = 1; v <= 100; v++) {
      assert.equal(decisionV1(story, vote - 1, v), null);
      const result = decisionV1(story, vote, v)!;
      assert.equal(result.rate, 0);
      assert.equal(result.votes.length, 5);
      assert.equal(result.yes, result.votes.filter((b) => b.yes).length);
      const enacted = decisionV1(story, vote + 1, v)!;
      assert.equal(enacted.rate > 0, result.yes >= 3);
      outcomes.add(enacted.rate > 0);
      assert.deepEqual(decisionV1(story, 180, v), enacted);
    }
    assert.equal(outcomes.size, 2);
  }
  const rules = (await freeze(["companies"], 180)).economyV1!.rules;
  for (const rule of rules) {
    const start = rule.story * 4 + 3;
    const outcomes = new Set<string>();
    for (let v = 1; v <= 100; v++) {
      const at = (day: number) => economyV1([rule], day, v)[0];
      assert.equal(at(start - 1), undefined);
      const opening = at(start);
      if (!opening) continue;
      assert.equal(opening.state, "open");
      assert.equal(at(start + 2).payroll, 0);
      const close = at(start + 3);
      outcomes.add(close.state);
      assert.equal(
        close.cost,
        opening.setup + close.staff * opening.job.salary_min,
      );
      if (start + 33 <= 180)
        assert.equal(at(start + 33).payroll, 2 * close.payroll);
      if (start + 63 <= 180) assert.equal(at(start + 63).staff, 0);
    }
    assert.deepEqual(outcomes, new Set(["hired", "unfilled"]));
  }
  assert.equal(decisionV1(45, 180, 1), null);
  for (const day of [
    1, 3, 7, 11, 69, 70, 71, 73, 74, 83, 91, 104, 134, 143, 175, 180,
  ]) {
    const data = await freeze(["vacancies", "companies"], day);
    const before = JSON.stringify(data);
    const task = prepare(
      {
        version: 2,
        title: "Рынок",
        prompt: "Сравните зарплаты",
        controls: false,
        formulas: [],
        metrics: [
          {
            source: "vacancies",
            op: "sum",
            field: "Зарплата от",
            base: [],
            target: [],
          },
        ],
      },
      country,
      data,
    );
    const distinct = new Set();
    for (let v = 1; v <= 100; v++) {
      const active = jobs.filter((j) => j.opens <= day && j.closes >= day);
      const offers = active.map((j, i) => {
        const o = marketAt(day, v, data.policyV1!.rules)(j);
        const initial = offerV1(j, v);
        const story =
          events.find(
            (e) =>
              e.company_id === j.company_id &&
              [68, 80, 88, 140, 172].includes(e.id),
          )?.id / 4;
        const rate = decisionV1(story, day, v)?.rate ?? 0;
        const delta =
          j.opens === 1
            ? Math.min(
                Math.floor((j.salary_min * rate) / 100),
                Math.floor((j.salary_min * 105) / 100) - initial.salary_min,
              )
            : 0;
        assert.equal(o.salary_min, initial.salary_min + delta);
        assert.equal(o.law?.amount ?? 0, delta);
        assert(Math.abs(o.salary_min - j.salary_min) <= j.salary_min * 0.05);
        assert.equal(o.salary_max - o.salary_min, j.salary_max - j.salary_min);
        assert.equal(data.vacancies![i]["Зарплата от"], j.salary_min);
        return o;
      });
      const effects = economyV1(data.economyV1!.rules, day, v);
      for (const e of effects)
        if (e.state === "open") offers.push({ ...e.job, law: null });
      distinct.add(JSON.stringify(offers));
      const get = resolver(country, country.people, data, [], v);
      assert.deepEqual(
        get("vacancies").map((r) => [
          r["Зарплата от"],
          r["Зарплата до"],
          r.Занятость,
        ]),
        offers.map((o) => [o.salary_min, o.salary_max, o.employment_type]),
      );
      for (const c of get("companies")) {
        const original = data.companies!.find(
          (r) => r.Компания === c.Компания,
        )!;
        const e = effects.find((r) => r.name === c.Компания);
        assert.equal(
          c.Сотрудники,
          Number(original.Сотрудники) + (e?.staff ?? 0),
        );
        assert.equal(c.Баланс, Number(original.Баланс) - (e?.cost ?? 0));
        assert.equal(
          c["Чистая прибыль"],
          Number(original["Чистая прибыль"]) - (e?.cost ?? 0),
        );
        const found = get("vacancies").filter((j) => j.Компания === c.Компания);
        assert.equal(found.length, c["Число вакансий"]);
        assert(
          found.every(
            (v) =>
              v["Компания · Сотрудники"] === c.Сотрудники &&
              v["Компания · Чистая прибыль"] === c["Чистая прибыль"],
          ),
        );
        assert.equal(
          c["Минимум зарплат по вакансиям"],
          Math.min(...found.map((j) => Number(j["Зарплата от"]))),
        );
        assert.equal(
          c["Максимум зарплат по вакансиям"],
          Math.max(...found.map((j) => Number(j["Зарплата до"]))),
        );
      }
      assert.equal(
        task.compute(country.people, [], v)[0],
        offers.reduce((s, o) => s + o.salary_min, 0),
      );
    }
    assert.equal(distinct.size, 100);
    assert.equal(JSON.stringify(data), before);
    console.log(day, distinct.size);
  }
}
test().finally(() => db().end());
