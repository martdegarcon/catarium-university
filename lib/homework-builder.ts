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
