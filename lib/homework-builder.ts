import { z } from "zod";
export const sources = {
  people: "Политики",
  parties: "Партии",
  ministries: "Министерства",
  results: "Итоги проектов",
  responses: "Реакции партий",
  companies: "Компании",
  vacancies: "Вакансии",
  news: "Новости · события",
  coverage: "Тексты новостей",
  labor_market_news: "Новости рынка труда",
};
export const activeOps = {
  count: "Количество",
  countDistinct: "Число разных значений",
  sum: "Сумма",
  avg: "Среднее",
  share: "Доля, %",
  rank: "Место",
  leaders: "Лидеры",
};
export const ops = {
  ...activeOps,
  mean: "Среднее",
  median: "Медиана",
  min: "Минимум",
  max: "Максимум",
  distinct: "Число разных значений",
};
export const comparisons = {
  eq: "=",
  ne: "≠",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
  contains: "содержит текст",
  empty: "нет данных",
  filled: "есть данные",
};
export const numericOps = [
  "sum",
  "mean",
  "median",
  "min",
  "max",
  "avg",
  "rank",
];
const filter = z.strictObject({
  field: z.string().max(80),
  op: z.enum(Object.keys(comparisons) as (keyof typeof comparisons)[]),
  value: z.string().trim().max(500),
});
const metric = z.strictObject({
  period: z.string().optional(),
  currency: z.string().optional(),
  op: z.enum(Object.keys(ops) as (keyof typeof ops)[]),
  field: z.string().max(80),
  base: z.array(filter).max(8),
  target: z.array(filter).max(8),
});
export const definition = z.strictObject({
  version: z.literal(1),
  ruleVersion: z.literal(2).optional(),
  source: z.enum(Object.keys(sources) as (keyof typeof sources)[]),
  title: z.string().trim().min(1).max(160),
  prompt: z.string().trim().min(1).max(12000),
  metrics: z.array(metric).min(1).max(21),
  controls: z.boolean(),
});
export type Definition = z.infer<typeof definition>;
export type Metric = z.infer<typeof metric>;
export type Filter = z.infer<typeof filter>;
export type Column = { name: string; numeric: boolean; values: string[] };
export type Preview = {
  day?: number;
  labels: string[];
  reference: (string | number)[];
  reasons?: (string | null)[];
  variants: {
    no: number;
    answers: (string | number)[];
    reasons?: (string | null)[];
  }[];
  unique: number;
};

export const researchTables = {
  storyLinks: "Политики, новости и вакансии",
  careers: "Карьерные периоды",
  speeches: "Выступления политиков",
  discussions: "Встречи и переписка",
  connections: "Пары политиков",
  transfers: "Назначения и отставки",
};
export const researchHints: Record<keyof typeof researchTables, string> = {
  storyLinks:
    "Одна строка на сюжет с дня заявления. Вакансия из новости открыта до обсуждения. Вакансия по закону появляется только после вступления закона в силу. Суммы в KAT. Пустые поля означают отсутствие события на дату среза.",
  careers:
    "Строка — период учёбы, службы или работы по учебной модели. Годы включают обе границы.",
  speeches:
    "Строка — одно опубликованное заявление. Для подсчёта людей используйте разные имена.",
  discussions:
    "Строка — завершённый протокол. Различайте очную встречу и письменный обмен. Дата соответствует дню ответа.",
  connections:
    "Строка — уникальная пара. Общая организация не доказывает встречу. В поле «Участники» можно искать любое из двух имён.",
  transfers:
    "Строка — одна смена министра. Доступно с дня 8 в группе с кадровыми перестановками.",
};
export type ResearchTable = keyof typeof researchTables;
const translatedHints: Record<ResearchTable, [string, string]> = {
  storyLinks: [
    "One row per story from the date of the announcement. The vacancy mentioned in the news stays open until the discussion. A vacancy created by law appears only when that law takes effect. Amounts are in KAT. A blank field means the event has not occurred by the selected date.",
    "从声明发布之日起，每个事件占一行。新闻中的职位开放至讨论开始。依法设立的职位在法律生效后才出现。金额以 KAT 计。空白表示截至所选日期该事件尚未发生。",
  ],
  careers: [
    "Each row covers one period of study, service or employment in the simulation. Both the start and end years are included.",
    "每行记录模拟中的一段学习、服役或工作经历，含起止年份。",
  ],
  speeches: [
    "Each row is a published statement. Count distinct names to count people.",
    "每行是一份已发布的声明。统计人数时请按姓名去重。",
  ],
  discussions: [
    "Each row is a completed record. Distinguish in-person meetings from written exchanges. The date is the date of the reply.",
    "每行是一份完整记录。请区分面谈和书面交流。日期为回复日。",
  ],
  connections: [
    "Each row is a distinct pair. A shared organisation does not establish that the two people met. Search the Participants field for either name.",
    "每行是一对不重复的人物。同属一个机构不能证明两人见过面。可在参与者字段中搜索任一姓名。",
  ],
  transfers: [
    "Each row records one change of minister. Available from day 8 for groups with personnel changes enabled.",
    "每行记录一次部长更替。启用人事变动的小组从第 8 天起可查看。",
  ],
};
export function researchHint(key: ResearchTable, locale: string) {
  if (locale === "ru") return researchHints[key];
  return translatedHints[key][locale === "zh" ? 1 : 0];
}
export function isResearch(name: string): name is ResearchTable {
  return Object.hasOwn(researchTables, name);
}
export const tables = {
  ...sources,
  partyMembers: "Политики × партии",
  ministryMembers: "Политики × министерства",
  ...researchTables,
};
export type Table = keyof typeof tables;
export const tableName = z.enum(Object.keys(tables) as Table[]);
export const arithmetic = {
  difference: "Разность",
  ratio: "Отношение",
  percent: "Отношение, %",
  sum: "Сумма",
};
const formula = z.strictObject({
  left: z.int().min(0),
  right: z.int().min(0),
  op: z.enum(Object.keys(arithmetic) as (keyof typeof arithmetic)[]),
});
export const mixedDefinition = definition
  .omit({ source: true })
  .extend({
    version: z.literal(2),
    metrics: z
      .array(metric.extend({ source: tableName }))
      .min(1)
      .max(21),
    formulas: z.array(formula).max(20),
  })
  .refine(
    (d) =>
      d.metrics.length + d.formulas.length <= 21 &&
      d.formulas.every(
        (f) =>
          f.left < d.metrics.length &&
          f.right < d.metrics.length &&
          f.left !== f.right,
      ),
  );
export type Mixed = z.infer<typeof mixedDefinition>;
export function tablesFor(d: Mixed) {
  return [...new Set(d.metrics.map((m) => m.source))];
}
