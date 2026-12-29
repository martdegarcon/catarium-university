import {
  extensionColumns,
  extensions,
  extensionFactory,
  documents,
} from "./catalog-extensions";
import { extras, readSettings, type Settings } from "./catalog-runtime";
import { leaders } from "../opinion-leaders";
import { experts } from "./story-comments";
import type { PoolClient } from "pg";
import type { Fields } from "../course-exchange";
import { uuid } from "./world-id.mjs";
import {
  fail,
  headers,
  publications,
  type Edit,
  type Source,
  type Table,
} from "./catalog-sections";

// The same list governs the template, the parser and which tables can receive an INSERT.
// Sections tied to a calendar, report or profile have separate rules in catalog-extensions.
const identity: Record<string, string> = {
  Genders: "label",
  Politicians: "name",
  Education: "politician_uuid sequence_number",
  Universities: "name",
  Provinces: "name",
  Parties: "label",
  Ministries: "label",
  PartyMembers: "politician_uuid",
  MinistryMembers: "politician_uuid ministry_uuid",
  Government: "politician_uuid position_uuid",
  PartyOffices: "name",
  MinistryOffices: "label",
  GovernmentOffices: "label",
  Platforms: "party",
  News: "day title_ru",
  LaborNews: "day title_ru",
  Posts: "day kind author_id author_role object_type object_id body_ru",
  Companies: "name_ru",
  Jobs: "company_id title_ru location_ru employment_type opens closes",
  Production: "company_id day product resource partner_id",
  OldCompanies: "name_ru",
  OldJobs: "company_id title_ru location_ru employment_type",
  OldLabor: "language published_at title",
  OldNews: "language published_at title",
};
export function canAdd(s: Source) {
  return !!extensions[s.name] || !!identity[s.page ? "OldNews" : s.name];
}
export function addColumns(s: Source) {
  if (extensions[s.name]) return extensionColumns(s);
  const ignore = new Set(["id", "uuid", "source_row", "numbers"]);
  if (
    s.fields.includes("label") ||
    ["Companies", "OldCompanies"].includes(s.name)
  )
    ignore.add("name");
  if (s.fields.includes("description_ru")) ignore.add("description");
  if (s.fields.includes("title_ru")) {
    ignore.add("title");
    ignore.add("location");
  }
  return headers(s).filter((k) => !ignore.has(k));
}
export function instructions(s: Source) {
  const lines = [
    "Заполните только лист " +
      s.name +
      " со строки 2. Каждая строка создаёт новую запись. Существующие записи сохраняются.",
    "Лист «Пример» показывает формат. Для полей со ссылками копируйте коды с листа «Справочник», если он есть.",
    "Сохраните Meta и заголовки. Не используйте формулы. Даты — ГГГГ-ММ-ДД, дни — от 1 до 180, логические поля — true или false.",
    "Списки записывайте по одному элементу на строку в ячейке. Для перевода используйте колонки ru, en и zh.",
    "Одинаковые записи отклоняются. Для исправления существующей записи скачайте книгу в режиме обновления.",
  ];
  if (extensions[s.name]) lines.push(extensions[s.name].help);
  if (s.picture)
    lines.push(
      "Для картинки укажите в " +
        s.picture +
        " имя JPG, PNG или WebP с расширением и приложите файл при загрузке." +
        (["CountryImages", "Leaders", "Covers"].includes(s.name)
          ? " Поле обязательно."
          : " Можно оставить пустым."),
    );
  if (s.name === "Genders")
    lines.push(
      "Укажите название в label. Скачайте свежий шаблон Politicians, чтобы выбрать новое значение gender_uuid.",
    );
  if (s.name === "Politicians")
    lines.push(
      "source_name можно пропустить. Членство и образование добавляйте после создания политика, используя его новый код.",
    );
  if (s.name === "Parties" || s.name === "Ministries")
    lines.push(
      "В label укажите название. Численность определяется по составу. Участников можно добавить отдельно.",
    );
  if (s.name === "Jobs")
    lines.push(
      "employment_type — contract, full-time или hybrid. Открытие и закрытие включительно. Зарплаты в целых KAT.",
    );
  if (s.name === "Production")
    lines.push(
      "Заполняйте вместе quantity и unit, partner_id и relation. Для партнёра укажите другую компанию.",
    );
  if (s.name === "Companies")
    lines.push(
      "В thesis укажите false для новой компании. Суммы в KAT с точностью до двух знаков после запятой.",
    );
  if (publications.has(s.name)) {
    lines.push(
      s.name === "Posts"
        ? "kind — blog, vk или telegram. Нужны тексты body на трёх языках. Заголовки можно пропустить."
        : "kind — " +
            (s.name === "News" ? "background" : "labor") +
            ". Заполните title и body на трёх языках.",
    );
    lines.push(
      "Заполните author_role или author_id. Например, для публикации компании укажите company в author_role и object_type, а её код в object_id.",
      "Для ссылки на вакансию используйте job и ID открытой в этот день вакансии. Без переменных оставьте fact_ids пустым.",
    );
    if (s.name === "News")
      lines.push(
        "Для новости без привязки к объекту укажите editorial в author_role и оставьте object_type и object_id пустыми.",
      );
  }
  if (s.page || s.name === "OldLabor")
    lines.push(
      "Язык language — ru, en или zh. Дату публикации запишите в формате ГГГГ-ММ-ДД.",
    );
  return lines;
}

export async function lookups(
  c: PoolClient,
  s: Source,
  loaded?: Settings,
  language = "ru",
) {
  const lang = language === "zh" ? "zh" : language === "en" ? "en" : "ru";
  const list: string[][] = [];
  async function refs(
    field: string,
    table: string,
    key = "uuid",
    label = "name",
  ) {
    const { rows } = await c.query(
      "select " +
        key +
        " as id," +
        label +
        " as label from " +
        table +
        " order by label,id",
    );
    for (const r of rows) list.push([field, r.id, r.label]);
  }
  const cols = addColumns(s);
  for (const [k, t] of Object.entries({
    gender_uuid: "dataset_gender",
    province_uuid: "dataset_province",
    university_uuid: "dataset_university",
    politician_uuid: "politician",
    political_party_uuid: "political_party",
    ministry_uuid: "ministry",
  }))
    if (cols.includes(k)) await refs(k, t);
  if (cols.includes("position_uuid"))
    await refs(
      "position_uuid",
      s.name === "Government"
        ? "government_position"
        : s.name === "PartyMembers"
          ? "political_party_position"
          : "ministry_position",
    );
  if (cols.includes("party")) await refs("party", "political_party", "name");
  if (cols.includes("company_id"))
    await refs(
      s.name === "Production" ? "company_id / partner_id" : "company_id",
      s.name === "OldJobs" ? "public.companies" : "campus.companies",
      "id",
      "name_ru",
    );
  const settings = loaded ?? (await readSettings(c));
  const ed = settings.editorial;
  const profiles = [
    ...leaders.map((l) => [
      l.id,
      ed?.Leaders?.[l.id]?.["name_" + lang] ?? l.name[lang],
    ]),
    ...extras(ed, "Leaders").map((l) => [l.id, l["name_" + lang]]),
  ];
  if (s.name === "Bills") await refs("party_uuid", "political_party");
  for (const r of list) {
    const section = (
      {
        gender_uuid: "Genders",
        party_uuid: "Parties",
        political_party_uuid: "Parties",
        ministry_uuid: "Ministries",
      } as Record<string, string>
    )[r[0]];
    if (section) r[2] = ed?.[section]?.[r[1]]?.label ?? r[2];
  }
  if (s.name === "Events") await refs("ministry_name", "ministry", "name");
  if (s.name === "Coverage")
    for (const r of extras(ed, "Events"))
      list.push([r.language, r.id, r.title]);
  if (s.name === "Comments") {
    for (const [id, n] of Object.entries(experts))
      list.push([
        "comments",
        id,
        ed?.Experts?.[id]?.[lang] ??
          n[lang === "en" ? 1 : lang === "zh" ? 2 : 0],
      ]);
    for (const r of extras(ed, "Experts"))
      list.push(["comments", r.id, r[lang]]);
    for (const [id, n] of profiles) list.push(["opinions", id, n]);
  }
  if (s.name === "Covers") {
    for (const [id, n] of profiles) list.push(["profile_id", id, n]);
    await refs("profile_id", "campus.companies", "'company-'||id", "name_ru");
    await refs("profile_id", "politician", "'person-'||uuid");
    list.push(["profile_id", "residents", "Жители Катариума"]);
  }
  if (s.name === "Press")
    for (const { sheet, fields: f } of settings.delivery?.changes ?? [])
      if (sheet === "News" && +f.id >= 1000000)
        list.push(["id", f.id, f["title_" + lang]]);
  if (["Rates", "DocumentValues"].includes(s.name))
    for (const [id, title] of documents(ed)) list.push(["document", id, title]);
  if (publications.has(s.name)) {
    for (const [id, n] of profiles) list.push(["author_role", id, n]);
    await refs("company", "campus.companies", "id", "name_ru");
    await refs(
      "job",
      "campus.vacancies",
      "id",
      "title_ru || ' · дни ' || opens || '–' || closes",
    );
    await refs("politician", "politician");
    await refs("party", "political_party");
    for (const [role, name] of Object.entries({
      company: "Компания",
      editorial: "Редакция",
      reporter: "Корреспондент",
      local: "Жители Катариума",
    }))
      list.push(["author_role", role, name]);
  }
  return list;
}

export function additions({ source: s, rows }: Table, revision: string) {
  if (!canAdd(s))
    fail("В этом разделе можно только обновлять существующие строки.");
  if (extensions[s.name]) return extensionFactory(s, rows, revision);
  const keys = identity[s.page ? "OldNews" : s.name].split(" ");
  const key = (r: Fields) =>
    JSON.stringify(
      keys.map((k) =>
        (k === "published_at" ? (r[k]?.slice(0, 10) ?? "") : (r[k] ?? ""))
          .trim()
          .toLowerCase()
          .replace(/\s+/g, " "),
      ),
    );
  const used = new Set(rows.map(key));
  let next = rows.reduce(
    (max, r) =>
      Math.max(
        max,
        Number(s.name === "Politicians" ? r.source_row : r.id) || 0,
      ),
    s.name === "News" ? 999999 : 0,
  );
  return (r: Fields, number: number): Edit => {
    const bad = (msg: string) =>
      fail(s.name + " · строка " + number + " · " + msg);
    for (const k of ["day", "opens", "closes", "sequence_number"])
      if (/^0+\d+$/.test(r[k])) r[k] = String(Number(r[k]));
    if (s.fields.includes("label")) r.name = r.label;
    if (s.fields.includes("name_ru") || s.locked.includes("name_ru"))
      r.name = r.name_ru;
    for (const k of ["description", "title", "location"])
      if (Object.hasOwn(r, k + "_ru")) r[k] = r[k + "_ru"];
    if (s.name === "Politicians") {
      r.source_row = String(++next);
      r.source_name ||= r.name;
    }
    if (s.locked.includes("numbers")) r.numbers = "0";
    if (s.name === "News" && r.kind !== "background")
      bad("Для дополнительной новости укажите background в kind.");
    if (r.language && !["ru", "en", "zh"].includes(r.language))
      bad("Язык — ru, en или zh.");
    const unique = key(r);
    if (used.has(unique))
      bad(
        "Запись уже есть или повторена в файле. Проверьте поля " +
          keys.join(", ") +
          ".",
      );
    used.add(unique);
    if (s.name === "News" || s.page) r.id = String(++next);
    else if (s.name !== "Platforms")
      r[s.keys[0]] = uuid(["catalog", s.name, revision, unique].join("/"));
    const changed = headers(s).filter((k) => !["id", "uuid"].includes(k));
    return { source: s, number, row: r, previous: {}, changed, added: true };
  };
}
