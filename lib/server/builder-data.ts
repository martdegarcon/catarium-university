import { courseRows } from "./release-data";
import { baseCourse } from "./course-data";
import { type Crisis } from "@/lib/server/crisis";
import { headline, report } from "@/lib/server/news-copy";
import { pressRows } from "./press";
import type { Country, Person } from "./politics-snapshot";
import type { Definition, Column } from "../homework-builder";
import { db } from "./db";
import type { PoolClient, Pool } from "pg";
export type Source = Definition["source"];
export type Row = Record<string, string | string[] | number | null | undefined>;
const yes = (v?: boolean | null) => (v == null ? null : v ? "Да" : "Нет");
export function project(
  country: Country,
  people: Person[],
  source: Source,
): Row[] {
  if (source === "parties" || source === "ministries") {
    return country[source].map((org) => {
      const members = people.filter((p) =>
        p[source].some(
          (m) =>
            m.is_active &&
            (source === "parties"
              ? m.political_party_uuid
              : m.ministry_uuid) === org.uuid,
        ),
      );
      return {
        Название: org.name,
        Описание: org.description,
        Действует: yes(org.is_active),
        "Численность по справочнику":
          source === "parties" ? members.length : org.numbers,
        Политиков: members.length,
        Женщин: members.filter((p) => p.gender === "Женский").length,
        "В браке": members.filter((p) => p.is_married).length,
        "Всего детей": members.reduce((n, p) => n + (p.children ?? 0), 0),
      };
    });
  }
  const lookup = (list: { uuid: string; name: string }[]) =>
    new Map(list.map((x) => [x.uuid, x.name]));
  const regions = lookup(country.regions),
    parties = lookup(country.parties),
    ministries = lookup(country.ministries);
  return people.map((p) => {
    const active = (m: Person["parties"][number]) => m.is_active;
    const positions = (list: Person["parties"]) =>
      list
        .filter(active)
        .flatMap((m) => (m.position?.name ? [m.position.name] : []));
    const education = p.education as {
      university?: { name: string; is_foreign: boolean };
      education_level?: string;
    }[];
    const year = p.birthday ? Number(p.birthday.slice(0, 4)) : null;
    const names = (
      entries: Person["parties"],
      dict: Map<string, string>,
      key: "political_party_uuid" | "ministry_uuid",
    ) => entries.filter(active).flatMap((m) => dict.get(m[key] ?? "") ?? []);
    return {
      Имя: p.name,
      Пол: p.gender,
      "Дата рождения": p.birthday,
      Регион: regions.get(p.province_uuid ?? ""),
      Партия: names(p.parties, parties, "political_party_uuid"),
      "В браке": yes(p.is_married),
      "Число детей": p.children,
      Служба: yes(p.military_service),
      "Высших образований": education.length,
      "Учёная степень": p.degree_field,
      "Действующие министерства": names(
        p.ministries,
        ministries,
        "ministry_uuid",
      ),
      Имущество: p.property_types,
      "Год рождения": year,
      "Возраст на 17.12.2026":
        year && p.birthday
          ? 2026 - year - Number(p.birthday.slice(5, 10) > "12-17")
          : null,
      "Видов имущества": new Set(p.property_types).size,
      "Должность в партии": positions(p.parties),
      "Должность в министерстве": positions(p.ministries),
      "Число министерств": p.ministries.filter(active).length,
      "В правительстве": yes(p.government.some(active)),
      "Должность в правительстве": positions(p.government),
      Вуз: education.flatMap((e) => e.university?.name ?? []),
      "Первый вуз": education[0]?.university?.name,
      "Второй вуз": education[1]?.university?.name,
      "Зарубежный вуз": yes(education.some((e) => e.university?.is_foreign)),
      "Уровень образования": education.flatMap((e) => e.education_level ?? []),
    };
  });
}
// Only explicitly selected teaching data. Never query a table supplied by a client.
export async function shared(
  source: Source,
  client: Pool | PoolClient = db(),
  day = 1,
  periods: Crisis[] = [],
  course = baseCourse,
): Promise<Row[] | null> {
  const query = async (sql: string, params: unknown[]) => ({
    rows: await courseRows(sql, params, client, { course, day }),
  });
  if (source === "results")
    return (
      await query(
        `select r.day "Учебный день",r.story "Сюжет",c.name "Компания",r.project "Проект",r.ministry_name "Министерство",r.reason "Основание",r.pay_delta "Изменение средней зарплаты",r.profit_delta "Изменение прибыли",r.profit_delta "Изменение баланса", (c.average_salary+sum(r.pay_delta) over w)::float8 "Средняя зарплата после проекта",(c.net_profit+sum(r.profit_delta) over w)::float8 "Прибыль после проекта" from campus.results r join campus.companies c on c.id=r.company_id where r.language='ru' and r.day<=$1 window w as (partition by r.company_id order by r.day) order by r.day`,
        [day],
      )
    ).rows;
  if (source === "responses")
    return (
      await query(
        `select day "Учебный день",story "Сюжет",party "Партия",company "Компания",project "Проект",ministry_name "Министерство",statement "Заявление" from campus.responses where language='ru' and day<=$1 order by day`,
        [day],
      )
    ).rows;
  if (source === "companies")
    return (
      await query(
        `select region "Провинция",sector "Отрасль",coalesce(name_ru,name) "Компания",coalesce(description_ru,description) "Описание",employee_count::float8 "Сотрудники",average_salary::float8 "Средняя зарплата", founded_year::float8 "Год основания",authorized_capital::float8 "Уставный капитал",net_profit::float8 "Чистая прибыль",balance::float8 "Баланс",
 (select count(*)::int from campus.vacancies v where $1 between v.opens and v.closes and v.company_id=c.id) "Число вакансий",
 (select min(salary_min)::float8 from campus.vacancies v where $1 between v.opens and v.closes and v.company_id=c.id) "Минимум зарплат по вакансиям",
 (select max(salary_max)::float8 from campus.vacancies v where $1 between v.opens and v.closes and v.company_id=c.id) "Максимум зарплат по вакансиям"
 from campus.companies_at($1) c order by id`,
        [day],
      )
    ).rows;
  if (source === "vacancies")
    return (
      await query(
        `select coalesce(c.name_ru,c.name) "Компания",coalesce(v.title_ru,v.title) "Вакансия",coalesce(v.location_ru,v.location) "Город",v.employment_type "Занятость",v.salary_min::float8 "Зарплата от",v.salary_max::float8 "Зарплата до",v.requirements "Требования",coalesce(v.description_ru,v.description) "Описание",
 c.employee_count::float8 "Компания · Сотрудники",c.average_salary::float8 "Компания · Средняя зарплата",
 c.founded_year::float8 "Компания · Год основания",c.authorized_capital::float8 "Компания · Уставный капитал",
 c.net_profit::float8 "Компания · Чистая прибыль",c.balance::float8 "Компания · Баланс",
 coalesce(c.description_ru,c.description) "Компания · Описание" from campus.vacancies v left join campus.companies_at($1) c on c.id=v.company_id where $1 between v.opens and v.closes order by v.id`,
        [day],
      )
    ).rows;
  if (source === "coverage") {
    const base = (
      await query(
        `select n.id "ID новости",n.id "Учебный день",n.story "Сюжет",n.tags[1] "Компания",n.tags[2] "Провинция",n.category "Категория",a.author "Автор",a.title "Заголовок",a.content "Текст",char_length(a.content) "Длина текста" from campus.coverage a join campus.news n on n.id=a.event_id and n.language=a.language where n.language='ru' and n.id<=$1 and a.desk=0 order by n.id`,
        [day],
      )
    ).rows;
    for (const row of base) {
      const id = Number(row["ID новости"]);
      row.Заголовок = headline(id, "ru", course);
      row.Текст = report(id, "ru", String(row.Текст), course);
      row["Длина текста"] = Array.from(row.Текст).length;
    }
    return [...base, ...pressRows(day, "coverage", periods)];
  }
  if (source === "news" || source === "labor_market_news") {
    const base = (
      await query(
        `select id "Учебный день",story "Сюжет",tags[1] "Компания",ministry_name "Ведомство",category "Категория",tags "Теги",author "Автор",language "Язык",to_char(published_at,'YYYY-MM-DD') "Дата",extract(year from published_at)::int "Год",extract(month from published_at)::int "Месяц",substring(reading_time from '[0-9]+')::int "Минут чтения" from ${source === "news" ? "campus.editions" : "campus.news"} where language='ru' and id<=$1 order by id`,
        [day],
      )
    ).rows;
    return source === "news"
      ? [
          ...base.map((r) => ({ ...r, "ID новости": r["Учебный день"] })),
          ...pressRows(day, "news", periods),
        ]
      : base;
  }
  return null;
}
export function values(row: Row, key: string) {
  const v = row[key];
  return v == null || v === "" ? [] : Array.isArray(v) ? v : [v];
}
export function columns(rows: Row[]): Column[] {
  return Object.keys(rows[0] ?? {}).map((name) => {
    const all = rows.flatMap((r) => values(r, name)),
      numeric = all.some((v) => typeof v === "number");
    return {
      name,
      numeric,
      values: numeric
        ? []
        : [...new Set(all.map(String).filter((v) => v.length <= 120))].sort(
            (a, b) => a.localeCompare(b, "ru"),
          ),
    };
  });
}
