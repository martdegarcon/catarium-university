import type { Fields } from "../course-exchange";
import { columns } from "../course-exchange";

export type Source = {
  name: string;
  title: string;
  group: string;
  table?: string;
  keys: string[];
  fields: string[];
  locked: string[];
  picture?: string;
  page?: number;
};
export const sources: Source[] = [];
let group = "Страна и образование";
function define(
  name: string,
  title: string,
  table: string,
  keys: string,
  fields: string,
  locked = "",
  picture?: string,
  page?: number,
) {
  sources.push({
    name,
    title,
    group,
    table,
    keys: keys.split(" "),
    fields: fields.split(" ").filter(Boolean),
    locked: locked.split(" ").filter(Boolean),
    picture,
    page,
  });
}
define(
  "Country",
  "История страны, география, карта и главы государства",
  "",
  "id",
  "ru en zh",
);
define(
  "CountryImages",
  "Иллюстрации страны и портреты руководителей",
  "",
  "id",
  "",
  "",
  "image",
);
define(
  "Politicians",
  "Политики, семья, служба и имущество",
  "politician",
  "uuid",
  "name source_name birthday gender_uuid province_uuid is_married children military_service degree_field property_types",
  "source_row",
  "avatar_path",
);
define(
  "Education",
  "Образование политиков",
  "politician_education",
  "uuid",
  "politician_uuid university_uuid sequence_number education_level",
);
define(
  "Universities",
  "Университеты",
  "dataset_university",
  "uuid",
  "name is_foreign",
);
define("Provinces", "Провинции", "dataset_province", "uuid", "name");
define(
  "Genders",
  "Названия в справочнике пола",
  "dataset_gender",
  "uuid",
  "label",
  "name",
);
group = "Политика и управление";
for (const [name, title, table] of [
  ["Parties", "Партии", "political_party"],
  ["Ministries", "Министерства", "ministry"],
]) {
  define(
    name,
    title,
    table,
    "uuid",
    "label description is_active reveal_day",
    "name numbers",
    "image",
  );
}
define(
  "PartyMembers",
  "Членство в партиях",
  "political_party_member",
  "uuid",
  "political_party_uuid position_uuid is_active reveal_day",
  "politician_uuid",
);
define(
  "MinistryMembers",
  "Состав министерств",
  "ministry_member",
  "uuid",
  "politician_uuid ministry_uuid position_uuid is_active reveal_day",
);
define(
  "Government",
  "Правительство",
  "government",
  "uuid",
  "politician_uuid position_uuid is_active reveal_day",
);
define(
  "PartyOffices",
  "Партийные должности",
  "political_party_position",
  "uuid",
  "name",
);
define(
  "MinistryOffices",
  "Должности в министерствах",
  "ministry_position",
  "uuid",
  "label",
  "name",
);
define(
  "GovernmentOffices",
  "Должности правительства",
  "government_position",
  "uuid",
  "label",
  "name",
);
define(
  "Platforms",
  "Программы партий",
  "campus.positions",
  "party",
  "agenda agenda_en agenda_zh",
);
define("Debates", "Выступления по дням", "campus.debate", "day", "ru en zh");
define("Bills", "Названия законопроектов", "", "id", "ru en zh");
group = "Новости, блоги и соцсети";
for (const [name, title] of [
  ["News", "Новости семестра"],
  ["LaborNews", "Новости рынка труда"],
  ["Posts", "Блоги, ВКонтакте и Telegram"],
] as const) {
  const cols = columns(name).slice(1);
  define(
    name,
    title,
    "",
    "id",
    cols.slice(6).join(" "),
    cols.slice(0, 6).join(" "),
    "image",
  );
}
define(
  "Leaders",
  "Лидеры общественного мнения",
  "",
  "id",
  "name_ru name_en name_zh role_ru role_en role_zh bio_ru bio_en bio_zh",
  "",
  "image",
);
define("Experts", "Эксперты", "", "id", "ru en zh");
define(
  "Comments",
  "Комментарии экспертов и мнения",
  "",
  "id",
  "ru en zh",
  "story kind choice",
);
define("Covers", "Обложки соцсетей", "", "id", "", "", "image");
define(
  "Events",
  "Исходные события и материалы рынка",
  "campus.news",
  "id language",
  "title content author outlet category reading_time tags published_at labor_title labor_content",
  "company_id story ministry_name labor_id",
  "image_url",
);
define(
  "Coverage",
  "Публикации трёх редакций",
  "campus.coverage",
  "event_id language desk",
  "title content author outlet focus evidence question",
);
define(
  "Press",
  "Авторы, рубрики и теги фоновых новостей",
  "",
  "id",
  "author_ru author_en author_zh category_ru category_en category_zh tags_ru tags_en tags_zh reading_time_ru reading_time_en reading_time_zh",
  "day",
);
group = "Рынок труда и экономика";
const company =
  "name name_ru name_en name_zh description description_ru description_en description_zh employee_count average_salary founded_year authorized_capital net_profit balance";
const job =
  "company_id title title_ru title_en title_zh description description_ru description_en description_zh salary_min salary_max location location_ru location_en location_zh employment_type requirements";
define(
  "Companies",
  "Компании и финансовые показатели",
  "campus.companies",
  "id",
  company.replace(" name_ru", "") + " sector region thesis",
  "name_ru",
  "logo_url",
);
define(
  "Jobs",
  "Вакансии и требования",
  "campus.vacancies",
  "id",
  job + " requirements_en requirements_zh opens closes",
  "",
  "image",
);
define(
  "Production",
  "Продукция, ресурсы, финансирование и связи",
  "campus.production",
  "id",
  "company_id day product quantity unit resource funding partner_id relation",
);
define(
  "Effects",
  "Влияние проектов на зарплаты и прибыль",
  "campus.effects",
  "story",
  "profit_delta pay_delta reason reason_en reason_zh",
);
define("Documents", "Документы АВЕНТЫ", "", "id", "ru en zh", "day");
define(
  "DocumentValues",
  "Исходные значения ведомости и маршрута АВЕНТЫ",
  "",
  "id",
  "value",
);
define("Rates", "Ставки, часы и лимиты АВЕНТЫ", "", "id", "amount");
group = "Архив прежней версии";
define(
  "OldCompanies",
  "Архив компаний",
  "public.companies",
  "id",
  company,
  "",
  "logo_url",
);
define("OldJobs", "Архив вакансий", "public.vacancies", "id", job);
const article = "title content author tags category reading_time published_at";
define(
  "OldLabor",
  "Архив рынка труда",
  "public.labor_market_news",
  "id",
  article,
  "language",
  "image_url",
);
export const archiveSize = 3000;
export function archive(page: number) {
  return {
    name: "OldNews" + page,
    title: "Архив новостей · часть " + page,
    group: "Архив прежней версии",
    table: "public.news",
    keys: ["id", "language"],
    fields: article.split(" "),
    locked: [],
    picture: "image_url",
    page,
  } satisfies Source;
}
export const isArchive = (s: Source) => s.name.startsWith("Old");
export const code = (s: Source, r: Fields) =>
  r.record_id || s.keys.map((k) => r[k]).join("/");
export const headers = (s: Source) => [
  ...s.keys,
  ...s.locked,
  ...s.fields,
  ...(s.picture ? [s.picture] : []),
];
export const editable = (s: Source) => [
  ...s.fields,
  ...(s.picture ? [s.picture] : []),
];
export const publications = new Set(["News", "LaborNews", "Posts"]);
export type Table = { source: Source; rows: Fields[] };
export type Edit = {
  source: Source;
  added?: boolean;
  previous: Fields;
  row: Fields;
  changed: string[];
  number: number;
};
export class CatalogError extends Error {
  constructor(
    message: string,
    public status = 422,
  ) {
    super(message);
  }
}
export function fail(message: string, status?: number): never {
  throw new CatalogError(message, status);
}
