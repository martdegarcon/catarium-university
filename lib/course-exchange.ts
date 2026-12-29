export const languages = ["ru", "en", "zh"] as const;
export type Lang = (typeof languages)[number];
export type Fields = Record<string, string>;
export const names = [
  "News",
  "Posts",
  "Jobs",
  "LaborNews",
  "Production",
  "Companies",
  "Tasks",
  "Metrics",
  "Facts",
  "References",
] as const;
export type Sheet = (typeof names)[number];
export const sections = ["materials", "templates", ...names] as const;
export type Section = (typeof sections)[number];
export const usesDayRange = (section: Section) =>
  section !== "References" && section !== "Companies";
export const materialSheets = [
  "News",
  "Posts",
  "Jobs",
  "LaborNews",
  "Production",
  "Companies",
] as const;
export const isMaterial = (name: string) =>
  materialSheets.some((s) => s === name);
export function sheets(section: Section): readonly Sheet[] {
  if (section === "materials") return materialSheets;
  if (section === "templates") return ["Tasks", "Metrics", "Facts"];
  return [section];
}
export const isPublication = (sheet: string) =>
  sheet === "News" || sheet === "LaborNews" || sheet === "Posts";
export function columns(sheet: Sheet) {
  const fields = {
    News: "day kind author_id author_role object_type object_id title_i18n body_i18n fact_ids",
    LaborNews:
      "day kind author_id author_role object_type object_id title_i18n body_i18n fact_ids",
    Posts:
      "day kind author_id author_role object_type object_id title_i18n body_i18n fact_ids",
    Jobs: "company_id first_day last_day title_i18n employment salary_min salary_max currency description_i18n location_i18n requirements_i18n",
    Production:
      "company_id period_start product_i18n volume unit funding currency partner_id relation_i18n resource",
    Companies:
      "name_i18n employee_count average_salary authorized_capital net_profit balance currency",
    Tasks: "title_i18n prompt_i18n first_day last_day submission_mode",
    Metrics: "task_id operation source field group_by filter_id day unit",
    Facts: "task_id source_type source_id day statement_i18n explanation_i18n",
    References: "type label_i18n valid_from valid_to",
  }[sheet];
  return [
    "id",
    ...fields
      .split(" ")
      .flatMap((f) =>
        f.endsWith("_i18n") ? languages.map((l) => f.slice(0, -4) + l) : [f],
      ),
  ];
}
export const numeric = new Set([
  "day",
  "first_day",
  "last_day",
  "salary_min",
  "salary_max",
  "volume",
  "funding",
  "employee_count",
  "average_salary",
  "authorized_capital",
  "net_profit",
  "balance",
  "valid_from",
  "valid_to",
]);
export type Dataset = Record<Sheet, Fields[]>;
export type Scope = {
  group: string;
  section: Section;
  from_day: number;
  to_day: number;
};
export type Issue = {
  sheet: string;
  row: number;
  column: string;
  code: string;
  message: string;
};
export type Edit = {
  sheet: Sheet;
  id: string;
  column: string;
  before: string;
  after: string;
};
export type Packet = {
  batchId: string;
  digest: string;
  expiresAt: string;
  groups: string[];
  baseRevision: string;
  effectiveDay: number;
  affectedDays: number[];
  works: { group: string; id: string }[];
  added: number;
  updated: number;
  unchanged: number;
  previews: {
    group: string;
    variant: number;
    items: { sheet: string; id: string; day: number; text: string }[];
  }[];
};
export type Catalogue = {
  imports?: { id: string; revision: number; section: string }[];
  history?: { id: string; day: number | null }[];
  revision: string;
  rows: Dataset;
  groups: { id: string; name: string; next: number; last: number }[];
  origin: string;
};
export type Report = {
  errors: Issue[];
  diff: Edit[];
  added: number;
  updated: number;
  unchanged: number;
  digest?: string;
  idMap?: Record<string, Record<string, string>>;
  version?: string;
  samples?: { variant: number; id: string; field: string; text: string }[];
};
export const captions: Record<Section, [string, string, string]> = {
  materials: [
    "Все публикации, вакансии и экономика",
    "All publications, jobs and economy",
    "全部发布内容、职位和经济数据",
  ],
  templates: [
    "Условия заданий и правила проверки",
    "Templates and private rules",
    "模板与私有规则",
  ],
  News: ["Новости", "News", "新闻"],
  LaborNews: ["Новости рынка труда", "Labor market news", "劳动力市场新闻"],
  Posts: ["Блоги и соцсети", "Blogs and social media", "博客与社交媒体"],
  Jobs: ["Вакансии", "Jobs", "招聘"],
  Production: [
    "Производство, ресурсы и связи",
    "Production, resources and partners",
    "生产、资源与合作伙伴",
  ],
  Companies: ["Работодатели и финансы", "Employers and finances", "雇主与财务"],
  Tasks: ["Тексты и сроки заданий", "Task text and periods", "作业内容与期限"],
  Metrics: ["Формулы расчёта для проверки", "Calculation rules", "计算规则"],
  Facts: [
    "Источники и подсказки для проверки",
    "Sources and review notes",
    "核查来源和提示",
  ],
  References: [
    "Политики, партии, вузы и компании · справочник",
    "Politicians, parties, universities and companies · References",
    "政治人物、政党、高校和企业 · 参考表",
  ],
};
