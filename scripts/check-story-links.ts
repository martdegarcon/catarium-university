import assert from "node:assert/strict";
import { db } from "../lib/server/db";
import { snapshot } from "../lib/server/politics-snapshot";
import { variantPeople } from "../lib/server/tasks";
import { generator } from "../lib/server/variants.mjs";
import { freeze, resolver } from "../lib/server/mixed";
import { cabinet } from "../lib/server/personnel";
async function check() {
  const country = await snapshot(db());
  const gen = generator(country.people),
    seen = new Set<string>();
  const days = [3, 69, 70, 71, 74, 180];
  const sets = await Promise.all(
    days.map((day) => freeze(["storyLinks", "vacancies", "speeches"], day)),
  );
  const signatures = new Set<string>();
  for (let v = 1; v <= 100; v++) {
    const variant = gen.next("stories" + v, seen);
    seen.add(variant.signature);
    const base = variantPeople(country, variant.changes);
    for (const [i, day] of days.entries()) {
      const { people, history } = cabinet(base, {
        worldDay: day,
        personnelVersion: 1,
      });
      const get = resolver(country, people, sets[i], history, v);
      const links = get("storyLinks"),
        speeches = get("speeches"),
        jobs = get("vacancies");
      assert.equal(links.length, Math.floor((day + 1) / 4));
      for (const row of links) {
        const speech = speeches.find(
          (s) => s["Учебный день"] === row["День новости"],
        );
        assert.equal(speech?.Имя, row.Инициатор);
        assert.equal(speech?.Компания, row.Компания);
        if (row["Статус на дату среза"] === "Открыта")
          assert(
            jobs.some(
              (j) =>
                j.Компания === row.Компания &&
                j.Вакансия === row["Вакансия из новости"] &&
                j["Зарплата от"] === row["Зарплата от"],
            ),
          );
      }
      if (day === 3) assert(!links[0].Ответ);
      if (day >= 69) {
        const r = links[16];
        if (day === 69) assert(!r["Итог голосования"]);
        if (day <= 70) assert(!r["Вакансия по закону"]);
        if (day === 71) {
          const hired = jobs.find((j) => j.Вакансия === "Специалист по квотам");
          assert.equal(Boolean(hired), r["Итог голосования"] === "Принят");
          assert.equal(hired?.["Зарплата от"], r["Предложение по закону от"]);
        }
      }
      if (day === 180) signatures.add(JSON.stringify(links));
    }
  }
  assert.equal(signatures.size, 100);
  console.log("100 variants, 6 cutoffs, stories and rosters OK");
}
check().finally(() => db().end());
