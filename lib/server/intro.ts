import type { Country, Person } from "./politics-snapshot";
import type { Spec } from "./tasks";

// These names and the order of the answer fields form part of version 1.
const parties = [
  "Справедливый Катариум",
  "Баланс и перспектива",
  "Независимый Катарий",
  "Новый Катариум",
  "Зеленый Катариум",
];
const foreignOffice =
  "Министерство иностранных дел и международного сотрудничества";
const ministries = [
  "Министерство по делам гражданской обороны",
  "Министерство здравоохранения",
  "Министерство науки, образования и культуры",
  "Министерство природных ресурсов и экологии",
  foreignOffice,
  "Министерство энергетики",
  "Министерство финансов",
  "Министерство цифрового развития, связи и массовых коммуникаций",
];
const field = (label: string, digits = 0) => ({ label, digits });
const controlFields = ["В браке", "Есть дети", "Всего детей"].map((label) =>
  field("Контроль по всему реестру · " + label),
);
function percent(n: number, total: number) {
  return total ? Math.round((n * 10000) / total) / 100 : "н/д";
}
const member = (p: Person, name?: string) =>
  p.parties.some(
    (m) => m.is_active && (!name || m.political_party?.name === name),
  );
const staff = (p: Person, name?: string) =>
  p.ministries.some((m) => m.is_active && (!name || m.ministry?.name === name));
const age = (p: Person) =>
  p.birthday
    ? 2026 -
      Number(p.birthday.slice(0, 4)) -
      Number(p.birthday.slice(5, 10) > "12-17")
    : NaN;
type Case = {
  spec: Spec;
  compute: (people: Person[], country: Country) => (number | string)[];
};
function intro(
  number: number,
  title: string,
  prompt: string,
  fields: Spec["fields"],
  calculate: Case["compute"],
  party?: string,
): Case {
  return {
    spec: {
      id:
        "intro-v1-" +
        number +
        (party ? "-" + (parties.indexOf(party) + 1) : ""),
      intro: number,
      party,
      title,
      prompt,
      fields: [...fields, ...controlFields],
    },
    compute(people, country) {
      const answers = calculate(people, country);
      return [
        ...answers,
        people.filter((p) => p.is_married).length,
        people.filter((p) => Number(p.children) > 0).length,
        people.reduce((n, p) => n + (p.children ?? 0), 0),
      ];
    },
  };
}
function ranking(number: 1 | 2 | 5 | 6) {
  const party = number === 1 || number === 6,
    foreign = number >= 5,
    min = number === 6;
  const names = party ? parties : ministries;
  const label = min ? "минимум" : "максимум";
  const filter = party ? member : staff;
  return intro(
    number,
    (foreign ? "Два зарубежных образования" : "Второе высшее") +
      (party ? " в партиях" : " в министерствах"),
    "Для каждой организации разделите число " +
      (foreign
        ? "людей с двумя подтверждёнными зарубежными образованиями"
        : "людей со вторым высшим образованием") +
      " на число всех её действующих участников. Отметьте " +
      label +
      " по точным долям, включая всех при равенстве. Обоснуйте вывод." +
      (foreign
        ? " Неизвестная страна не подтверждает зарубежное образование. Дополнительно посчитайте людей хотя бы с одним подтверждённым зарубежным образованием по всем организациям этой категории вместе, без повторов. Объясните разницу условий."
        : ""),
    [
      ...names.flatMap((name) => [
        field(name + " · доля, %", 2),
        { ...field(name + " · " + label), flag: true },
      ]),
      ...(foreign
        ? [field("Хотя бы одно зарубежное образование · человек")]
        : []),
    ],
    (people) => {
      const groups = names.map((name) => {
        const all = people.filter((p) => filter(p, name));
        const count = all.filter(
          (p) =>
            p.education.length >= 2 &&
            (!foreign ||
              p.education
                .slice(0, 2)
                .every((e) => e.university?.is_foreign === true)),
        ).length;
        return { total: all.length, count };
      });
      const result = groups.flatMap(({ total, count }) => [
        percent(count, total),
        Number(
          total > 0 &&
            groups.every(
              (g) =>
                !g.total ||
                (min
                  ? count * g.total <= g.count * total
                  : count * g.total >= g.count * total),
            ),
        ),
      ]);
      if (foreign)
        result.push(
          people.filter(
            (p) =>
              filter(p) &&
              p.education.some((e) => e.university?.is_foreign === true),
          ).length,
        );
      return result;
    },
  );
}
function subset(
  number: number,
  title: string,
  prompt: string,
  baseLabel: string,
  targetLabel: string,
  base: (p: Person, c: Country) => boolean,
  target: (p: Person) => boolean,
  party?: string,
) {
  return intro(
    number,
    title,
    prompt,
    [
      field(baseLabel),
      field(targetLabel),
      field("Доля в выбранной группе, %", 2),
    ],
    (people, country) => {
      const all = people.filter((p) => base(p, country));
      const n = all.filter(target).length;
      return [all.length, n, percent(n, all.length)];
    },
    party,
  );
}
const born = (p: Person, c: Country, region: string) =>
  c.regions.some((r) => r.uuid === p.province_uuid && r.name === region);
export const introCases: Case[] = [
  ranking(1),
  ranking(2),
  ...parties.map((party) =>
    subset(
      3,
      "Возраст и второе высшее · " + party,
      "Отберите членов партии «" +
        party +
        "» со вторым высшим образованием. Какой процент из них строго старше 40 лет на 17.12.2026? Объясните выбор знаменателя.",
      "Со вторым высшим",
      "Из них старше 40 лет",
      (p) => member(p, party) && p.education.length >= 2,
      (p) => age(p) > 40,
      party,
    ),
  ),
  subset(
    4,
    "Возраст сотрудников МИД",
    "Отберите сотрудников Министерства иностранных дел и международного сотрудничества со вторым высшим образованием. Какая доля из них строго моложе 40 лет на 17.12.2026? Объясните, как учтены сорокалетние.",
    "Со вторым высшим",
    "Из них моложе 40 лет",
    (p) => staff(p, foreignOffice) && p.education.length >= 2,
    (p) => age(p) < 40,
  ),
  ranking(5),
  ranking(6),
  subset(
    7,
    "Брак без детей",
    "Сколько членов политических партий состоят в браке и не имеют детей? Найдите их долю среди состоящих в браке членов партий. Укажите ограничения интерпретации.",
    "Члены партий в браке",
    "Из них без детей",
    (p) => member(p) && p.is_married === true,
    (p) => p.children === 0,
  ),
  subset(
    8,
    "Семьи уроженцев Катария",
    "Среди членов партий, родившихся в Катарии, определите долю людей с двумя и более детьми. Объясните правило отбора.",
    "Родились в Катарии",
    "Из них с двумя и более детьми",
    (p, c) => member(p) && born(p, c, "Катарий"),
    (p) => (p.children ?? 0) >= 2,
  ),
  subset(
    9,
    "Военная служба уроженцев Риума",
    "Среди сотрудников министерств, родившихся в Риуме, определите долю прошедших военную службу. Объясните, как исключены повторные членства.",
    "Сотрудники из Риума",
    "Из них прошли службу",
    (p, c) => staff(p) && born(p, c, "Риум"),
    (p) => p.military_service === true,
  ),
];
