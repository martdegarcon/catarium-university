import type { Country, Person } from "./politics-snapshot";

type Test = (p: Person) => boolean;
const count = (test: Test) => (rows: Person[]) => rows.filter(test).length;
const sum = (rows: Person[]) => rows.reduce((n, p) => n + (p.children ?? 0), 0);
const female: Test = (p) => p.gender === "Женский";
const male: Test = (p) => p.gender === "Мужской";
const married: Test = (p) => p.is_married === true;
const parent: Test = (p) => (p.children ?? 0) > 0;
const second: Test = (p) => p.education.length > 1;
const served: Test = (p) => p.military_service === true;
const staff: Test = (p) => p.ministries.some((m) => m.is_active);
const apartment: Test = (p) => !!p.property_types?.includes("Квартира");
const car: Test = (p) => !!p.property_types?.includes("Легковой автомобиль");
type Measure = [string, (rows: Person[]) => number, number?];
function compare(
  label: string,
  a: string,
  b: string,
  test: Test,
  target: Test,
): Measure[] {
  // Across the two strata these counts recover the three unique semester totals.
  // Where a count is already a question, replace it with an additional cross-tab.
  function controls(group: string, match: Test): Measure[] {
    const extra: Measure[] = [];
    if (test !== married && target !== married)
      extra.push([
        group + " · состоят в браке",
        count((p) => match(p) && married(p)),
      ]);
    else extra.push([group + " · мужчины", count((p) => match(p) && male(p))]);
    if (test !== parent && target !== parent)
      extra.push([
        group + " · имеют детей",
        count((p) => match(p) && parent(p)),
      ]);
    else
      extra.push([
        group + " · двое и более детей",
        count((p) => match(p) && (p.children ?? 0) >= 2),
      ]);
    extra.push([group + " · всего детей", (rows) => sum(rows.filter(match))]);
    return extra;
  }
  return [
    [a + " · всего", count(test)],
    [a + " · " + label, count((p) => test(p) && target(p))],
    [
      a + " · " + label + ", %",
      (r) => (100 * count((p) => test(p) && target(p))(r)) / count(test)(r),
      2,
    ],
    [b + " · всего", count((p) => !test(p))],
    [b + " · " + label, count((p) => !test(p) && target(p))],
    [
      b + " · " + label + ", %",
      (r) =>
        (100 * count((p) => !test(p) && target(p))(r)) /
        count((p) => !test(p))(r),
      2,
    ],
    ...controls(a, test),
    ...controls(b, (p) => !test(p)),
  ];
}
function task(id: string, title: string, prompt: string, metrics: Measure[]) {
  return {
    spec: {
      id,
      title,
      prompt,
      fields: metrics.map(([label, , digits]) => ({
        label,
        digits: digits ?? 0,
      })),
    },
    compute(rows: Person[]) {
      return metrics.map(([, calc, digits]) => {
        const v = calc(rows);
        if (!Number.isFinite(v)) throw Error("Undefined metric");
        const f = 10 ** (digits ?? 0);
        return Math.round(v * f) / f;
      });
    },
  };
}
export const legacyProperty = task(
  "property-v1",
  "Имущество и дети",
  "Сравните долю владельцев квартир среди родителей и людей без детей. Объясните, почему наличие квартиры не определяет уровень дохода.",
  compare("есть квартира", "С детьми", "Без детей", parent, apartment),
);

// Published IDs are immutable. New rules require a new version.
export const bank = [
  task(
    "family-v1",
    "Семейная структура политиков",
    "Сравните доли состоящих в браке среди мужчин и женщин. Опишите, что можно узнать о родительстве по этим данным. В среднее включите людей без детей.",
    [
      ["Состоят в браке", count(married)],
      ["Вне брака", count((p) => !married(p))],
      ["Есть дети", count(parent)],
      ["Нет детей", count((p) => !parent(p))],
      ["Всего детей", sum],
      ["Среднее число детей на политика", (r) => sum(r) / r.length, 2],
      ["Мужчины в браке", count((p) => male(p) && married(p))],
      ["Женщины в браке", count((p) => female(p) && married(p))],
      ["Детей у мужчин", (r) => sum(r.filter(male))],
      ["Детей у женщин", (r) => sum(r.filter(female))],
      ["Детей у состоящих в браке", (r) => sum(r.filter(married))],
      ["В браке и с детьми", count((p) => married(p) && parent(p))],
    ],
  ),
  task(
    "parents-v1",
    "Брак и родительство",
    "Сравните долю родителей в двух группах. Укажите разницу в процентных пунктах и возможные ограничения сравнения.",
    compare("есть дети", "В браке", "Вне брака", married, parent),
  ),
  task(
    "education-v1",
    "Образование и министерства",
    "Сравните доли людей со вторым высшим образованием среди действующих сотрудников министерств и остальных политиков. Сотрудника нескольких ведомств считайте один раз.",
    compare("второе высшее", "В министерствах", "Остальные", staff, second),
  ),
  task(
    "service-v1",
    "Служба и семейное положение",
    "Связана ли служба с различиями в доле состоящих в браке? Укажите возможный фактор, который стоит проверить дополнительно.",
    compare("в браке", "Служили", "Не служили", served, married),
  ),
  task(
    "property-v2",
    "Имущество и дети",
    "Разделите политиков на родителей и людей без детей. Для каждой группы укажите её размер, число владельцев квартир и их долю. В анализе сравните доли в процентных пунктах и объясните, можно ли по владению квартирой судить о доходе.",
    // In the childless group child counts are zero by definition. Keep
    // the cross-check for marital status, and both child counts for parents.
    compare("есть квартира", "С детьми", "Без детей", parent, apartment).slice(
      0,
      10,
    ),
  ),
  task(
    "transport-v1",
    "Автомобили и образование",
    "Сравните доли владельцев легковых автомобилей по наличию второго высшего образования. Другие виды транспорта не учитывайте.",
    compare("есть автомобиль", "Два высших", "Одно высшее", second, car),
  ),
];
export type Spec = Omit<(typeof bank)[number]["spec"], "fields"> & {
  fields: { label: string; digits: number; flag?: boolean }[];
  intro?: number;
  party?: string;
  researchVersion?: number;
  personnelVersion?: number;
  worldDay?: number;
  source?: string;
  controls?: boolean;
  definition?:
    | import("../homework-builder").Definition
    | import("../homework-builder").Mixed;
  tables?: import("../homework-builder").Table[];
  formulas?: number;
};
export function variantPeople(country: Country, changes: Person[]) {
  const byId = new Map(changes.map((p) => [p.uuid, p]));
  const people = country.people.map((p) => byId.get(p.uuid) ?? p);
  const sizes = partySizes(people);
  return people.map((p) => ({
    ...p,
    parties: p.parties.map((m) =>
      m.political_party
        ? {
            ...m,
            political_party: {
              ...m.political_party,
              numbers: sizes.get(m.political_party_uuid!) ?? 0,
            },
          }
        : m,
    ),
  }));
}
export function partySizes(people: Person[]) {
  const counts = new Map<string, number>();
  for (const p of people)
    for (const m of p.parties)
      if (m.is_active && m.political_party_uuid)
        counts.set(
          m.political_party_uuid,
          (counts.get(m.political_party_uuid) ?? 0) + 1,
        );
  return counts;
}
