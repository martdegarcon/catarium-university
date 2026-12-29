import { z } from "zod";
import type { Offer } from "./market";
import {
  availableInCrisis,
  isProject,
  crisisCopy,
  crisisDuration,
} from "./crisis";

export const locales = ["ru", "en", "zh"] as const;
export type Language = (typeof locales)[number];
export const builtinId = "economic_crisis";
const text = z.string().trim().min(1).max(32000);
const item = z.strictObject({ title: text, body: text });
const copy = z.strictObject({ ru: item, en: item, zh: item });
const pct = z.number().refine((n) => /^-?\d+(\.\d{1,2})?$/.test(String(n)));
const hide = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("none") }),
  z.strictObject({ mode: z.literal("fixed") }),
  z.strictObject({ mode: z.literal("count"), count: z.int().min(0) }),
  z.strictObject({ mode: z.literal("percent"), percent: pct.min(0).max(100) }),
]);
const rules = z.strictObject({
  name: z.string().trim().min(1).max(160),
  duration: z.int().min(1).max(180),
  companyIds: z.union([
    z.literal("all"),
    z
      .array(z.uuid())
      .min(1)
      .refine((items) => new Set(items).size === items.length),
  ]),
  employment: z
    .array(z.enum(["regular", "project"]))
    .min(1)
    .max(2)
    .refine((items) => new Set(items).size === items.length),
  hide,
  payDeltaPct: pct.min(-99).max(100),
});
export const definition = z.strictObject({
  rules,
  translations: z.array(copy).max(180),
});
export type Definition = z.infer<typeof definition>;
export type Rules = Definition["rules"];
export type Copy = z.infer<typeof copy>;
export type Version = Definition & {
  templateId: string;
  versionId: string;
  revision: number;
};
export type Announcement = { id: number; byVariant: Record<string, Copy> };
export type Scenario = {
  starts: number;
  ends: number;
  rules: Rules;
  versionId: string;
  news: Record<string, Announcement>;
};
export const original: Version = {
  templateId: builtinId,
  versionId: builtinId,
  revision: 1,
  rules: {
    name: "Экономический кризис",
    duration: crisisDuration,
    companyIds: "all",
    employment: ["regular"],
    hide: { mode: "fixed" },
    payDeltaPct: -5,
  },
  translations: Array.from({ length: crisisDuration }, (_, i) => {
    function translation(lang: Language) {
      const { title, content } = crisisCopy(
        { starts: 1, ends: 1 + crisisDuration },
        i + 1,
        lang,
      );
      return { title, body: content };
    }
    return {
      ru: translation("ru"),
      en: translation("en"),
      zh: translation("zh"),
    };
  }),
};

const errors = {
  FIELD: ["Проверьте поле", "Check field", "请检查字段"],
  EFFECT: [
    "Выберите изменение рынка или замену новости",
    "Choose a market change or news replacement",
    "请设置市场变化或新闻替换",
  ],
  REF: ["Переменная недоступна", "Variable unavailable", "变量不可用"],
  LANG: [
    "Заполните заголовок и текст на трёх языках с одинаковыми переменными",
    "Supply titles and text in all three languages using the same variables",
    "请使用相同变量填写三种语言的标题和正文",
  ],
  SLOT: [
    "Фоновая новость занята",
    "Background story already reserved",
    "背景新闻位置已被占用",
  ],
  TERM: [
    "Период выходит за пределы семестра или курса",
    "Outside the semester or course",
    "超出学期或课程范围",
  ],
  PAY: [
    "После округления ставка должна быть не меньше 1 KAT",
    "Pay must be at least 1 KAT after rounding",
    "取整后薪资不得低于 1 KAT",
  ],
  MISSING: [
    "Группа, участник или шаблон недоступны",
    "Group, participant or template unavailable",
    "班级、学生或模板不可用",
  ],
  DENIED: ["Нет доступа", "Access denied", "无权访问"],
  STALE: [
    "Данные изменились. Повторите проверку.",
    "Data changed. Preview again.",
    "数据已更改，请重新预览。",
  ],
  EMPTY: [
    "У сценария нет эффекта для группы",
    "The scenario has no effect on this group",
    "该情景对班级无影响",
  ],
  BUSY: [
    "На этот период уже назначен сценарий",
    "A scenario already covers this period",
    "该时段已有情景",
  ],
  TEMPORARY: [
    "Сценарии временно недоступны",
    "Scenarios temporarily unavailable",
    "情景暂不可用",
  ],
};
export class ScenarioError extends Error {
  constructor(
    public code: keyof typeof errors,
    public path: string,
    public status = 422,
    public day?: number,
    public termEnd?: string,
    public preview?: unknown,
  ) {
    super(errors[code][0]);
  }
  response(locale: Language, requestId: string) {
    const i = locales.indexOf(locale);
    const prefix = this.day
      ? [`День `, `Day `, `第 `][i] + this.day + (i === 2 ? " 天" : "") + " · "
      : "";
    return {
      code: this.code,
      path: this.path,
      day: this.day,
      termEnd: this.termEnd,
      preview: this.preview,
      error:
        prefix +
        errors[this.code][i] +
        " · " +
        this.path +
        (this.termEnd ? " · " + this.termEnd : ""),
      requestId,
    };
  }
}
export function parse<T extends z.ZodType>(
  schema: T,
  data: unknown,
): z.infer<T> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const path = issue.path.map(String);
  if (issue.code === "unrecognized_keys") path.push(issue.keys[0]);
  const index = path.indexOf("translations");
  const day =
    index >= 0 && path[index + 1] !== undefined
      ? Number(path[index + 1]) + 1
      : undefined;
  throw new ScenarioError(
    day ? "LANG" : "FIELD",
    path.join(".") || "request",
    422,
    day,
  );
}
export const token = /\{\{(role|fact):([\w.#-]+)\}\}/g;
export function validateDefinition(data: Definition, fixed: boolean) {
  const { rules: r, translations } = data;
  if (
    r.hide.mode === "fixed" &&
    (!fixed ||
      r.companyIds !== "all" ||
      r.employment.length !== 1 ||
      r.employment[0] !== "regular")
  )
    throw new ScenarioError("FIELD", "rules.hide.mode");
  if (translations.length && translations.length !== r.duration)
    throw new ScenarioError(
      "LANG",
      "translations",
      422,
      Math.min(translations.length, r.duration) + 1,
    );
  if (
    !translations.length &&
    !r.payDeltaPct &&
    (r.hide.mode === "none" ||
      (r.hide.mode === "count" && !r.hide.count) ||
      (r.hide.mode === "percent" && !r.hide.percent))
  )
    throw new ScenarioError("EFFECT", "rules.hide");
  for (const [i, post] of translations.entries()) {
    let expected: string | undefined;
    for (const l of locales) {
      const content = post[l].title + "\n" + post[l].body;
      const refs = [...new Set(content.match(token) ?? [])].sort().join(",");
      if (/[{}]/.test(content.replace(token, "")))
        throw new ScenarioError(
          "REF",
          "translations." + i + "." + l,
          422,
          i + 1,
        );
      if (expected !== undefined && expected !== refs)
        throw new ScenarioError(
          "LANG",
          "translations." + i + "." + l,
          422,
          i + 1,
        );
      expected = refs;
    }
  }
}

export function scenarioMarket<T extends Offer>(
  jobs: T[],
  r: Rules,
  day: number,
) {
  const groups = new Map<string, T[]>(),
    gone = new Set<string>(),
    prices = new Map<string, T>();
  const chosen = r.companyIds === "all" ? null : new Set(r.companyIds);
  const active = jobs.filter((j) => j.opens <= day && j.closes >= day);
  for (const j of active) {
    if (
      (chosen && !chosen.has(j.company_id)) ||
      !r.employment.includes(isProject(j) ? "project" : "regular")
    )
      continue;
    const bucket = groups.get(j.company_id) ?? [];
    bucket.push(j);
    groups.set(j.company_id, bucket);
  }
  const hide = r.hide;
  let requested =
    hide.mode === "count" || hide.mode === "fixed"
      ? (chosen?.size ?? groups.size) * (hide.mode === "fixed" ? 1 : hide.count)
      : 0;
  let payChanged = 0;
  const rate = 10000 + Math.round(r.payDeltaPct * 100);
  function pay(value: number) {
    const n = (BigInt(value) * BigInt(rate) + BigInt(5000)) / BigInt(10000);
    if (n < BigInt(1) || n > BigInt(Number.MAX_SAFE_INTEGER))
      throw new ScenarioError("PAY", "rules.payDeltaPct", 422, day);
    return Number(n);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => Buffer.compare(Buffer.from(a.id), Buffer.from(b.id)));
    const count =
      hide.mode === "count"
        ? hide.count
        : hide.mode === "percent"
          ? Math.floor((list.length * Math.round(hide.percent * 100)) / 10000)
          : 0;
    if (hide.mode === "percent") requested += count;
    for (const [i, job] of list.entries()) {
      if (hide.mode === "fixed" ? !availableInCrisis(job) : i < count) {
        gone.add(job.id);
        continue;
      }
      if (!r.payDeltaPct) continue;
      const salary_min = pay(job.salary_min),
        salary_max = pay(job.salary_max);
      if (salary_min > salary_max)
        throw new ScenarioError("PAY", "rules.payDeltaPct", 422, day);
      if (salary_min !== job.salary_min || salary_max !== job.salary_max)
        payChanged++;
      prices.set(job.id, { ...job, salary_min, salary_max });
    }
  }
  return {
    jobs: active
      .filter((j) => !gone.has(j.id))
      .map((j) => prices.get(j.id) ?? j),
    requested,
    hidden: gone.size,
    payChanged,
  };
}
export function applyMarkets<T extends Offer>(
  jobs: T[],
  runs: Scenario[],
  day: number,
) {
  for (const run of runs)
    if (run.starts <= day && day < run.ends)
      jobs = scenarioMarket(jobs, run.rules, day).jobs;
  return jobs;
}
export function announcement(
  runs: Scenario[],
  day: number,
  id: number,
  variant: number,
  lang: string,
) {
  for (const r of runs) {
    if (day < r.starts || day >= r.ends) continue;
    const slot = r.news[day];
    if (slot?.id === id)
      return (
        slot.byVariant[variant]?.[lang as Language] ??
        slot.byVariant[0]?.[lang as Language]
      );
  }
}
