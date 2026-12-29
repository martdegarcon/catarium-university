import { extraArticles } from "./catalog-articles";
import { dateArticle } from "../course-calendar";
import { laborCopy } from "@/lib/server/crisis";
import { db } from "./db";
import { readingCourse } from "./release-data";
import { marketBulletin } from "./course-delivery";
import { freeze, resolver } from "./mixed";
import { politicalState } from "./politics";
import { StudyError } from "./study";
import { economyV1 } from "./economy";
import type { Table } from "../homework-builder";
import { textCell, type DataRow } from "../my-data";

export async function studentData(
  user: string,
  day: number | undefined,
  names: Table[],
) {
  const state = await politicalState(user, day);
  if (!state?.variant)
    throw new StudyError(403, "Для этого дня нет доступного варианта");
  const { country, history, variant, day: currentDay } = state;
  const needs = new Set(names);
  if (
    needs.has("vacancies") ||
    needs.has("news") ||
    needs.has("coverage") ||
    needs.has("results") ||
    needs.has("responses") ||
    needs.has("labor_market_news")
  )
    needs.add("companies");
  if (needs.has("responses")) needs.add("speeches");
  const edition =
    needs.has("labor_market_news") || needs.has("news") || needs.has("coverage")
      ? await readingCourse(state.groupId, state.day, user)
      : undefined;
  const laborHeadlines = needs.has("labor_market_news")
    ? new Map(
        (
          await db().query(
            "select id,labor_title,labor_content from campus.editions where language='ru' and id<=$1",
            [state.day],
          )
        ).rows.map((r) => [r.id, r]),
      )
    : new Map();

  if (needs.has("speeches") || needs.has("discussions")) needs.add("companies");
  if (needs.has("news")) needs.add("coverage");
  const frozen = await freeze([...needs], state.day, "ru", state.groupId);
  const get = resolver(country, country.people, frozen, history, variant);
  const articles = new Map(
    needs.has("news") ? get("coverage").map((r) => [r["ID новости"], r]) : [],
  );
  const people = new Map(country.people.map((p) => [p.name, p.uuid]));
  const orgs = new Map(
    [...country.parties, ...country.ministries].map((p) => [p.name, p.uuid]),
  );
  const companies = new Map(
    frozen.companies?.map((c, i) => [
      String(c.Компания),
      frozen.companyIds![i],
    ]),
  );
  const jobs = [
    ...(frozen.marketV1 ?? []),
    ...economyV1(frozen.economyV1?.rules ?? [], state.day, variant)
      .filter((e) => e.state === "open")
      .map((e) => e.job),
  ];
  const speakers = new Map(
    needs.has("speeches")
      ? get("speeches").map((r) => [r["Учебный день"], r.Имя])
      : [],
  );
  function table(name: Table): DataRow[] {
    const result: DataRow[] = get(name).map((r, i) => {
      const row = { ...r };
      if (name === "news" || name === "coverage") delete row.Сюжет;
      if (name === "speeches") delete row["Факт публикации"];
      if (name === "companies")
        for (const field of [
          "Число вакансий",
          "Минимум зарплат по вакансиям",
          "Максимум зарплат по вакансиям",
        ])
          delete row[field];
      if (name === "partyMembers" || name === "ministryMembers") {
        for (const key of Object.keys(row))
          if (
            / · (Политиков|Женщин|В браке|Всего детей|Численность по справочнику)$/.test(
              key,
            )
          )
            delete row[key];
      }
      if (name === "parties" || name === "ministries")
        for (const field of [
          "Политиков",
          "Женщин",
          "В браке",
          "Всего детей",
          "Численность по справочнику",
        ])
          delete row[field];
      if (
        name === "people" ||
        name === "careers" ||
        name === "speeches" ||
        name === "partyMembers" ||
        name === "ministryMembers"
      )
        row["ID политика"] = people.get(String(r.Имя));
      if (name === "news" || name === "labor_market_news") {
        delete row.Теги;
        if (name === "news") {
          const article = articles.get(r["ID новости"]);
          if (!article) throw Error("Missing news edition");
          row.Заголовок = article.Заголовок;
          row.Текст = article.Текст;
        } else {
          const item = laborHeadlines.get(r["Учебный день"]);
          const content = laborCopy(
            Number(r["Учебный день"]),
            "ru",
            item.labor_content,
            frozen.crises ?? [],
          );
          const report = dateArticle(
            {
              id: item.id,
              day_number: item.id,
              published_at: "",
              title: item.labor_title,
              content,
              ...(edition && marketBulletin(edition, item.id, "ru")),
            },
            frozen.calendarStart,
            "ru",
            true,
          );
          row.Заголовок = report.title;
          row.Текст = report.content;
        }
      }
      if (name === "discussions") {
        row["ID инициатора"] = people.get(String(r.Инициатор));
        row["ID второго участника"] = people.get(String(r["Второй участник"]));
      }
      if (name === "connections" && Array.isArray(r.Участники))
        row["ID участников"] = r.Участники.map((n) => people.get(n) ?? "");
      if (name === "transfers") {
        row["ID назначенного"] = people.get(String(r.Назначение));
        row["ID выбывшего"] = people.get(String(r.Отставка));
      }
      if (name === "responses") {
        row["Выступающий"] = speakers.get(r["Учебный день"]);
        row["ID политика"] = people.get(String(row["Выступающий"]));
      }
      if (name === "parties") row["ID партии"] = country.parties[i].uuid;
      if (name === "ministries")
        row["ID министерства"] = country.ministries[i].uuid;
      if (name === "partyMembers")
        row["ID партии"] = orgs.get(String(r["Партия · Название"]));
      if (name === "ministryMembers")
        row["ID министерства"] = orgs.get(String(r["Министерство · Название"]));
      if (r.Компания && name !== "storyLinks" && companies.size)
        row["ID компании"] =
          companies.get(String(r.Компания)) ?? row["ID компании"];
      if (name === "vacancies") {
        const job = jobs[i];
        row["ID вакансии"] = job.id;
        row["ID компании"] = job.company_id;
        row["День открытия"] = job.opens;
      }
      return row;
    });
    if (
      edition &&
      (name === "labor_market_news" ||
        frozen.groupFeed?.plan.source !== "own") &&
      (name === "news" || name === "coverage" || name === "labor_market_news")
    ) {
      for (const item of extraArticles(
        edition,
        name === "labor_market_news" ? "LaborNews" : "News",
        "ru",
        currentDay,
        frozen.calendarStart,
      )) {
        const date = item.published_at.slice(0, 10);
        result.push({
          "Учебный день": item.day_number,
          "ID новости": item.id,
          Автор: item.author,
          Категория: item.category,
          Заголовок: item.title,
          Текст: item.content,
          ...(name === "coverage"
            ? { "Длина текста": Array.from(item.content).length }
            : {
                Язык: "ru",
                Дата: date,
                Год: +date.slice(0, 4),
                Месяц: +date.slice(5, 7),
              }),
        });
      }
    }
    return result;
  }
  return { table, day: state.day, limit: state.limit, variant };
}
export function selectRows(rows: DataRow[], params: URLSearchParams) {
  const col = params.get("field"),
    value = params.get("q")?.trim().toLowerCase() ?? "",
    op = params.get("op"),
    sort = params.get("sort");
  const result = rows.filter((r) => {
    const values = col ? [r[col]] : Object.values(r);
    if (col && op === "empty") return !textCell(r[col]);
    if (!value) return true;
    return values.some((v) => {
      if (op === "gt" || op === "lt")
        return (
          typeof v === "number" &&
          (op === "gt"
            ? v > Number(value.replace(",", "."))
            : v < Number(value.replace(",", ".")))
        );
      if (op === "eq")
        return (Array.isArray(v) ? v : [v]).some(
          (x) => textCell(x).toLowerCase() === value,
        );
      return textCell(v).toLowerCase().includes(value);
    });
  });
  const dir = params.get("desc") === "1" ? -1 : 1;
  if (sort && result[0] && Object.hasOwn(result[0], sort)) {
    const collator = new Intl.Collator("ru", { numeric: true });
    result.sort((a, b) => {
      const x = a[sort],
        y = b[sort];
      return (
        dir *
        (typeof x === "number" && typeof y === "number"
          ? x - y
          : collator.compare(textCell(x), textCell(y)))
      );
    });
  }
  return result;
}
