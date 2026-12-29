import { courseAt, baseCourse } from "./course-data";
import { feedFor } from "./group-news";
import { importedArticles, type PublishedNews } from "../news-import";
import { compileRules } from "./metric-rules";
import { courseRows } from "./release-data";
import { courseDate, calendarCopy } from "../course-calendar";
import { previewCalendar, groupOrigin } from "./study";
import {
  crises,
  crisisAt,
  crisisPay,
  availableInCrisis,
  type Crisis,
} from "@/lib/server/crisis";
import { headline } from "@/lib/server/news-copy";
import { newsroom } from "./editorial";
import { pressFacts } from "./press-facts";
import { authoredRuns } from "./scenario-runtime";
import { applyMarkets, announcement, type Scenario } from "./scenario-rules";
import { pressText } from "./press";
import { storyLinks, type StorySource } from "./story-links";
import { hiringReport } from "./economy";
import {
  economySQL,
  economyV1,
  revisedText,
  accounts,
  type Rule,
  type Effect,
} from "./economy";
import { marketAt, policySQL, type Policy, type Offer } from "./market";
import {
  tables,
  isResearch,
  tablesFor,
  arithmetic,
  type Mixed,
  type Table,
  type Column,
} from "../homework-builder";
import { columns, project, shared, type Row } from "./builder-data";
import { compile, controlFields, controlAnswers } from "./builder";
import type { Person, Country } from "./politics-snapshot";
import { StudyError } from "./study";
import { transaction } from "./db";

import { researchRows, researchSnapshot } from "./research";
import type { Transfer } from "./personnel";
export type Datasets = Partial<Record<Table, Row[]>> & {
  emptyColumns?: Partial<Record<Table, Column[]>>;
  groupFeed?: { plan: PublishedNews; day: number };
  calendarStart?: string;
  worldVersion?: 2;
  editorialVersion?: 1 | 2;
  economyV1?: { day: number; rules: Rule[] };
  storiesV1?: StorySource;
  companyIds?: string[];
  policyV1?: { day: number; rules: Policy[] };
  marketV1?: Offer[];
  crises?: Crisis[];
  authored?: Scenario[];
  research?: ReturnType<typeof researchSnapshot>;
};
import type { PoolClient } from "pg";
export async function freeze(
  names: Table[],
  day: number,
  language = "ru",
  groupId?: string,
): Promise<Datasets> {
  return transaction(async (client) => {
    await client.query(
      "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY",
    );
    return freezeWithClient(client, names, day, language, groupId);
  });
}
export async function freezeWithClient(
  client: PoolClient,
  names: Table[],
  day: number,
  language: string,
  groupId?: string,
): Promise<Datasets> {
  const data: Datasets = { worldVersion: 2, editorialVersion: 2 };
  if (
    groupId &&
    previewCalendar(day) &&
    names.some(
      (n) => n === "news" || n === "labor_market_news" || n === "coverage",
    )
  ) {
    const {
      rows: [anchor],
    } = await client.query(
      `select ${groupOrigin}::text as start from study_groups g join study_terms t on t.id=g.term where g.id=$1`,
      [groupId],
    );
    data.calendarStart = anchor?.start;
  }
  const course = groupId ? await courseAt(client, groupId, day) : baseCourse;
  if (groupId && (names.includes("news") || names.includes("coverage"))) {
    const plan = await feedFor(groupId, client);
    if (plan) data.groupFeed = { plan, day };
  }
  const sourceQuery = async (sql: string, params: unknown[]) => ({
    rows: await courseRows(sql, params, client, {
      day,
      course,
      lang: language,
    }),
  });
  const periods = await crises(groupId, day, client);
  if (periods.length) data.crises = periods;
  const authored = await authoredRuns(groupId, day, client);
  if (authored.length) data.authored = authored;
  if (
    names.some((n) =>
      ["companies", "vacancies", "coverage", "results", "storyLinks"].includes(
        n,
      ),
    )
  )
    data.economyV1 = {
      day,
      rules: (await sourceQuery(economySQL, [day])).rows,
    };
  if (names.includes("companies"))
    data.companyIds = (
      await sourceQuery("select id from campus.companies_at($1) order by id", [
        day,
      ])
    ).rows.map((r) => r.id);
  if (names.includes("companies") || names.includes("vacancies"))
    data.marketV1 = (
      await sourceQuery(
        "select id,company_id,opens,closes,salary_min::float8,salary_max::float8,employment_type from campus.vacancies where $1 between opens and closes order by id",
        [day],
      )
    ).rows;
  if (data.marketV1)
    data.policyV1 = {
      day,
      rules: (await sourceQuery(policySQL, [day])).rows,
    };
  const editionFacts = names.includes("coverage");
  if (names.includes("storyLinks") || (editionFacts && day >= 2)) {
    data.storiesV1 = {
      jobs: (
        await sourceQuery(
          "select id,company_id,opens,closes,employment_type,salary_min::float8,salary_max::float8,coalesce(to_jsonb(v)->>('title_'||$2::text),title) as title from campus.vacancies v where opens>1 and opens<=$1 order by id",
          [day, language],
        )
      ).rows,
      articles: (
        await sourceQuery(
          "select id,story,company_id,title from campus.editions where language='ru' and id<=$1 and id%4=3 order by id",
          [day],
        )
      ).rows.map((row) => ({
        ...row,
        title: headline(row.id, "ru", course),
      })),
    };
  }
  if (names.some(isResearch) || editionFacts) {
    const rows =
      editionFacts ||
      names.some((n) =>
        ["speeches", "discussions", "connections", "storyLinks"].includes(n),
      )
        ? (
            await sourceQuery(
              "select r.*,c.outlet,c.evidence from campus.responses r join campus.coverage c on c.event_id=r.day and c.language=r.language and c.desk=0 where r.language=$2 and r.day<=$1 order by r.day",
              [day, language],
            )
          ).rows
        : [];
    data.research = researchSnapshot(rows);
  }
  for (const name of names) {
    if (isResearch(name)) continue;
    if (name === "partyMembers" || name === "ministryMembers") continue;
    const rows = await shared(name, client, day, periods, course);
    if (
      data.calendarStart &&
      rows &&
      (name === "news" || name === "labor_market_news")
    ) {
      for (const row of rows) {
        const date = courseDate(
          data.calendarStart,
          Number(row["Учебный день"]),
        );
        row.Дата = date;
        row.Год = Number(date.slice(0, 4));
        row.Месяц = Number(date.slice(5, 7));
      }
    }
    if (rows) data[name] = rows;
  }
  if (data.marketV1 && crisisAt(periods, day)) {
    const market = data.marketV1;
    if (data.vacancies)
      data.vacancies = data.vacancies.filter((_, i) =>
        availableInCrisis(market[i]),
      );
    data.marketV1 = market.filter(availableInCrisis);
  }
  return data;
}
// One row per active link. A position must belong to the selected organisation.
export function resolver(
  country: Country,
  people: Person[],
  data: Datasets,
  history: Transfer[] = [],
  variant = 0,
  language = "ru",
) {
  const cache = { ...data };
  const personal = data.worldVersion === 2 ? variant : 0;
  const frozen = data.economyV1;
  const effects = frozen ? economyV1(frozen.rules, frozen.day, variant) : [];
  function financial(row: Row, e?: Effect, p = ""): Row {
    if (!e) return row;
    const a = accounts(
      e,
      Number(row[p + "Сотрудники"]),
      Number(row[p + "Средняя зарплата"]),
      Number(row[p + "Чистая прибыль"]),
      Number(row[p + "Баланс"]),
    );
    return {
      ...row,
      [p + "Сотрудники"]: a.employee_count,
      [p + "Средняя зарплата"]: a.average_salary,
      [p + "Чистая прибыль"]: a.net_profit,
      [p + "Баланс"]: a.balance,
    };
  }
  const deskCopy =
    data.coverage && data.editorialVersion
      ? newsroom(
          { ...country, people },
          personal,
          data.research?.publications ?? [],
          language,
        )
      : null;
  const details =
    data.coverage && data.storiesV1
      ? pressFacts(
          { ...country, people },
          personal,
          data,
          language,
          !data.editorialVersion,
        )
      : null;
  if (frozen && variant) {
    const daily = new Map<number, Effect[]>();
    if (data.coverage)
      cache.coverage = data.coverage.map((r, i) => {
        if (Number(r["ID новости"]) > 180) {
          const article = announcement(
            data.authored ?? [],
            Number(r["Учебный день"]),
            Number(r["ID новости"]),
            personal,
            language,
          );
          if (article)
            return {
              ...r,
              Заголовок: article.title,
              Текст: article.body,
              "Длина текста": Array.from(article.body).length,
            };
          const text =
            pressText(
              Number(r["ID новости"]),
              String(r.Текст),
              personal,
              language,
            ) +
            (details && Number(r["ID новости"]) > 1040 && r.Компания
              ? "\n\n" + details(Number(r["Учебный день"]))
              : "");
          return { ...r, Текст: text, "Длина текста": Array.from(text).length };
        }
        const day = Number(r["Учебный день"]);
        const dayEffects =
          daily.get(day) ?? economyV1(frozen.rules, day, variant, language);
        daily.set(day, dayEffects);
        if (data.editorialVersion === 2 && deskCopy) {
          const body = deskCopy.article(
            day,
            String(r.Текст),
            dayEffects,
            data.storiesV1?.jobs ?? [],
          );
          const text = data.calendarStart
            ? calendarCopy(body, data.calendarStart, language)
            : body;
          return { ...r, Текст: text, "Длина текста": Array.from(text).length };
        }
        const fix = (field: string) =>
          revisedText(
            String(r[field]),
            i % 3,
            String(r["Провинция"]),
            dayEffects,
          );
        const text =
          fix("Текст") +
          (deskCopy?.supplement(day, i % 3, dayEffects) ??
            hiringReport(day, i % 3, dayEffects));
        return {
          ...r,
          Заголовок: fix("Заголовок"),
          Текст: text,
          "Длина текста": Array.from(text).length,
        };
      });
    if (data.results)
      cache.results = data.results.map((r) => {
        const e = economyV1(
          frozen.rules,
          Number(r["Учебный день"]),
          variant,
        ).find((e) => e.name === r.Компания);
        return e
          ? {
              ...r,
              "Прибыль после проекта":
                Number(r["Прибыль после проекта"]) - e.cost,
            }
          : r;
      });
  }
  const crisis = crisisAt(data.crises ?? [], data.policyV1?.day ?? 0);
  if ((variant || crisis || data.authored) && data.marketV1) {
    // Frozen vacancy rows and offer metadata share the same immutable id order.
    const offers = data.marketV1.map(
      marketAt(
        data.policyV1?.day ?? 0,
        variant,
        data.policyV1?.rules ?? [],
        data.worldVersion ?? 1,
      ),
    );
    const extra = effects.filter((e) => e.state === "open");
    const applied = applyMarkets(
      [
        ...(crisis ? offers.map(crisisPay) : offers),
        ...extra.map((e) => e.job),
      ],
      data.authored ?? [],
      data.policyV1?.day ?? 0,
    );
    const kept = new Map(applied.map((j) => [j.id, j]));
    const jobs = offers.flatMap((j) => kept.get(j.id) ?? []);
    const open = extra
      .filter((e) => kept.has(e.job.id))
      .map((e) => ({ ...e, job: { ...e.job, ...kept.get(e.job.id) } }));
    const limits = new Map<string, number[]>();
    if (data.vacancies)
      cache.vacancies = data.vacancies
        .filter((_, i) => kept.has(offers[i].id))
        .map(
          (r, i): Row => ({
            ...financial(
              r,
              effects.find((e) => e.company_id === jobs[i].company_id),
              "Компания · ",
            ),
            "Зарплата от": jobs[i].salary_min,
            "Зарплата до": jobs[i].salary_max,
            Занятость: jobs[i].employment_type,
          }),
        );
    for (const e of open) {
      if (cache.vacancies) {
        const j = e.job,
          row =
            cache.vacancies[
              jobs.findIndex((b) => b.company_id === e.company_id)
            ];
        cache.vacancies.push({
          ...row,
          Вакансия: j.title,
          Описание: j.description,
          Занятость: j.employment_type,
          Требования: j.requirements,
          "Зарплата от": j.salary_min,
          "Зарплата до": j.salary_max,
        });
      }
    }
    if (data.companies) {
      const ids = data.companyIds!;
      for (const j of [...jobs, ...open.map((e) => e.job)]) {
        const pair = limits.get(j.company_id) ?? [Infinity, -Infinity];
        limits.set(j.company_id, [
          Math.min(pair[0], j.salary_min),
          Math.max(pair[1], j.salary_max),
        ]);
      }
      cache.companies = data.companies.map((r, i) => ({
        ...financial(
          r,
          effects.find((e) => e.company_id === ids[i]),
        ),
        "Число вакансий":
          jobs.filter((j) => j.company_id === ids[i]).length +
          open.filter((e) => e.company_id === ids[i]).length,
        "Минимум зарплат по вакансиям": limits.get(ids[i])?.[0] ?? null,
        "Максимум зарплат по вакансиям": limits.get(ids[i])?.[1] ?? null,
      }));
    }
  }
  if (data.groupFeed) {
    const { plan, day } = data.groupFeed;
    const imported = importedArticles(plan, day, variant);
    for (const source of ["news", "coverage"] as const) {
      if (!cache[source]) continue;
      const records = plan.source === "own" ? [] : cache[source].slice();
      for (const item of imported) {
        const date = item.published_at.slice(0, 10);
        const common = {
          "Учебный день": item.day_number,
          "ID новости": item.id,
          Автор: item.author,
          Категория: item.category,
          Компания: "",
          Сюжет: null,
        };
        records.push(
          source === "coverage"
            ? {
                ...common,
                Провинция: "",
                Заголовок: item.title,
                Текст: item.content,
                "Длина текста": Array.from(item.content).length,
              }
            : {
                ...common,
                Язык: "ru",
                Дата: date,
                Год: +date.slice(0, 4),
                Месяц: +date.slice(5, 7),
                "Минут чтения": parseInt(item.reading_time, 10),
                Ведомство: "",
                Теги: [],
              },
        );
      }
      cache[source] = records;
    }
  }
  function get(name: Table): Row[] {
    const rows = resolve(name);
    if (
      data.editorialVersion === 2 &&
      (name === "speeches" || name === "storyLinks")
    )
      return rows.map((r) => {
        const row = { ...r };
        delete row.Издание;
        return row;
      });
    return rows;
  }
  function resolve(name: Table): Row[] {
    if (cache[name]) return cache[name];
    if (isResearch(name)) {
      if (data.research?.version !== 1)
        throw new StudyError(409, "Нет снимка исследования");
      if (name === "storyLinks") {
        if (!data.storiesV1 || !frozen)
          throw new StudyError(409, "Нет снимка сюжетов");
        return (cache[name] = storyLinks(
          { ...country, people },
          variant,
          frozen.day,
          data.research.publications,
          data.storiesV1,
          frozen.rules,
          personal,
        ));
      }
      return (cache[name] = researchRows(
        name,
        country,
        people,
        data.research,
        history,
        personal,
      ).map((r, i) => ({ "Номер строки": i + 1, ...r })));
    }
    if (name === "people" || name === "parties" || name === "ministries")
      return (cache[name] = project(country, people, name));
    if (name !== "partyMembers" && name !== "ministryMembers")
      throw new StudyError(409, "Нет снимка выбранной таблицы");
    const party = name === "partyMembers";
    const kind = party ? "parties" : "ministries";
    const label = party ? "Партия" : "Министерство";
    const orgs = get(kind),
      profiles = get("people");
    const byId = new Map(country[kind].map((org, i) => [org.uuid, orgs[i]]));
    const rows: Row[] = [];
    people.forEach((p, index) => {
      for (const link of p[kind]) {
        if (!link.is_active) continue;
        const org = byId.get(
          (party ? link.political_party_uuid : link.ministry_uuid) ?? "",
        );
        if (!org) continue;
        const row = { ...profiles[index] };
        delete row[party ? "Партия" : "Действующие министерства"];
        delete row[party ? "Должность в партии" : "Должность в министерстве"];
        row["Должность"] = link.position?.name;
        for (const [key, value] of Object.entries(org))
          row[label + " · " + key] = value;
        rows.push(row);
      }
    });
    return (cache[name] = rows);
  }
  return get;
}
function calculate(f: Mixed["formulas"][number], values: (string | number)[]) {
  const a = values[f.left],
    b = values[f.right];
  if (typeof a !== "number" || typeof b !== "number") return "н/д";
  const x = Math.round(a * 100),
    y = Math.round(b * 100);
  if (f.op === "difference") return (x - y) / 100;
  if (f.op === "sum") return (x + y) / 100;
  if (!y) return "н/д";
  return (
    (Math.sign(x / y) *
      Math.round(
        (Math.abs(x) * (f.op === "percent" ? 10000 : 100)) / Math.abs(y),
      )) /
    100
  );
}
export function prepare(
  d: Mixed,
  country: Country,
  data: Datasets,
  history: Transfer[] = [],
) {
  const names = tablesFor(d);
  const reference = resolver(country, country.people, data, history);
  const meta = new Map(
    names.map((name) => {
      const fields = columns(reference(name));
      return [name, fields.length ? fields : (data.emptyColumns?.[name] ?? [])];
    }),
  );
  if (d.ruleVersion === 2) {
    const plan = compileRules(d, meta);
    const fields = [...plan.fields, ...(d.controls ? controlFields : [])];
    const spec = {
      title: d.title,
      prompt: d.prompt,
      fields: fields.map((f, i) => ({ ...f, label: i + 1 + ". " + f.label })),
      source: names.map((n) => tables[n]).join(", "),
      tables: names,
      controls: d.controls,
      formulas: d.formulas.length,
    };
    function measure(
      people: Person[],
      transfers: Transfer[] = history,
      variant = 0,
    ) {
      const get =
        people === country.people && !variant
          ? reference
          : resolver(country, people, data, transfers, variant);
      const metrics = plan.measure(get);
      if (d.controls)
        controlAnswers(people).forEach((value, i) =>
          metrics.push({
            label: controlFields[i].label,
            value,
            unit: "count",
            numerator: value,
            denominator: 1,
            reason: undefined,
          }),
        );
      return metrics;
    }
    return {
      spec,
      measure,
      compute: (people: Person[], transfers?: Transfer[], variant = 0) =>
        measure(people, transfers, variant).map((m) => m.value),
    };
  }
  // Previously issued versions retain the original formula and rounding rules.
  const parts = d.metrics.map((m) => {
    const cols = meta.get(m.source)!;
    if (!cols.length)
      throw new StudyError(400, "Нет данных для «" + tables[m.source] + "»");
    return compile(
      {
        ...d,
        version: 1,
        source:
          isResearch(m.source) ||
          m.source === "partyMembers" ||
          m.source === "ministryMembers"
            ? "people"
            : m.source,
        metrics: [m],
        controls: false,
      },
      cols,
    );
  });
  const fields = parts.map((p, i) => ({
    ...p.spec.fields[0],
    label: tables[d.metrics[i].source] + " · " + p.spec.fields[0].label,
  }));
  for (const f of d.formulas)
    fields.push({
      label:
        arithmetic[f.op] +
        " · № " +
        (f.left + 1) +
        " " +
        { difference: "−", sum: "+", ratio: "÷", percent: "÷" }[f.op] +
        " № " +
        (f.right + 1) +
        (f.op === "percent" ? " × 100" : ""),
      digits: 2,
    });
  if (new Set(fields.map((f) => f.label)).size !== fields.length)
    throw new StudyError(400, "Показатели повторяются. Измените условия.");
  if (d.controls) fields.push(...controlFields);
  const spec = {
    title: d.title,
    prompt: d.prompt,
    fields: fields.map((f, i) => ({ ...f, label: i + 1 + ". " + f.label })),
    source: names.map((n) => tables[n]).join(", "),
    tables: names,
    controls: d.controls,
    formulas: d.formulas.length,
  };
  function compute(
    people: Person[],
    transfers: Transfer[] = history,
    variant = 0,
  ) {
    const get =
      people === country.people && !variant
        ? reference
        : resolver(country, people, data, transfers, variant);
    const answers = parts.map(
      (p, i) => p.compute(get(d.metrics[i].source), people)[0],
    );
    for (const f of d.formulas) answers.push(calculate(f, answers));
    if (d.controls) answers.push(...controlAnswers(people));
    return answers;
  }
  return { spec, compute, measure: undefined };
}
