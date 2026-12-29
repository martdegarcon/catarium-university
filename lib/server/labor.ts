import {
  crises,
  crisisAt,
  crisisPay,
  availableInCrisis,
} from "@/lib/server/crisis";
import { authoredRuns } from "./scenario-runtime";
import { applyMarkets } from "./scenario-rules";
import type { Offer } from "./market";
import { courseRules } from "./semester-variant";
import { studyContext } from "./study";
import { marketAt } from "./market";
import { adjustCompany, economySQL, economyV1 } from "./economy";
import { courseRows, scopedRows } from "./release-data";
import type { PoolClient, QueryResultRow } from "pg";
import type { Pilot } from "./course-data";

function translate<T extends Record<string, unknown>>(
  record: T,
  lang: string,
  fields: string[],
) {
  const localized: Record<string, unknown> = { ...record };
  for (const field of fields)
    localized[field] = record[field + "_" + lang] || record[field];
  return localized as T;
}
export async function labor(userId: string, lang: string) {
  const { active, role } = await studyContext(userId);
  const day = active?.news_day ?? 1,
    variant = active?.variant_no ?? 0;
  const snapshot = await marketSnapshot(
    day,
    variant,
    active?.group_id,
    lang,
    role === "student",
    active?.course_version,
  );
  return { ...snapshot, archive: !!active?.aventaStart };
}

// Historical listings and the teacher's check use the same rules as today's market.
export async function marketSnapshot(
  day: number,
  variant: number,
  group: string | undefined,
  lang: string,
  student = true,
  courseVersion = 1,
  projection?: {
    client: PoolClient;
    course: Pilot;
    cache?: Map<string, QueryResultRow[]>;
  },
) {
  const employers =
    "select to_jsonb(c) as item from campus.companies_at($1) c order by name";
  // The cache belongs to one projected date and course, never to the request pool.
  async function projected(sql: string, params: unknown[]) {
    const scope = projection!;
    const key = JSON.stringify([sql, params]);
    const cached = scope.cache?.get(key);
    if (cached) return cached;
    const rows = await courseRows(sql, params, scope.client, {
      day,
      lang,
      course: scope.course,
    });
    scope.cache?.set(key, rows);
    return rows;
  }
  // A forecast reads the same listings on one consistent snapshot, before the proposed period.
  const [rules, list, periods] = projection
    ? ([
        await projected(economySQL, [day]),
        await projected(employers, [day]),
        [],
      ] as const)
    : await Promise.all([
        scopedRows(group, day, lang, economySQL, [day]),
        scopedRows(group, day, lang, employers, [day]),
        crises(group, day),
      ]);
  const crisis = crisisAt(periods, day);
  const runs = projection
    ? []
    : (await authoredRuns(group, day)).filter((r) => day < r.ends);
  const effects = economyV1(rules, day, variant, lang);
  const companies = new Map(
    list.map(({ item }) => [
      item.id,
      translate(
        adjustCompany(
          item,
          effects.find((e) => e.company_id === item.id),
        ),
        lang,
        ["name", "description"],
      ),
    ]),
  );
  if (student)
    for (const company of companies.values()) delete company.implementation;
  const adjust = marketAt(
    day,
    variant,
    rules,
    courseRules(courseVersion, day).market,
  );
  async function vacancies(id?: string, company?: string) {
    const sql = `select to_jsonb(v) as item from campus.vacancies v where $3 between opens and closes and ($1::uuid is null or id=$1) and ($2::uuid is null or company_id=$2) order by created_at desc,id`;
    // Count and percent are applied to the entire employer selection before looking up one vacancy.
    const params = [
      runs.length ? null : (id ?? null),
      runs.length ? null : (company ?? null),
      day,
    ];
    const base = projection
      ? await projected(sql, params)
      : await scopedRows(group, day, lang, sql, params);
    const extra = effects
      .filter(
        (e) =>
          e.state === "open" &&
          (runs.length || !id || e.job.id === id) &&
          (runs.length || !company || company === e.company_id),
      )
      .map((e) => ({ ...e.job, company: companies.get(e.company_id) }));
    const listings = [
      ...extra,
      ...base
        .filter(({ item }) => !crisis || availableInCrisis(item))
        .map(({ item }) => ({
          ...translate(crisis ? crisisPay(adjust(item)) : adjust(item), lang, [
            "title",
            "description",
            "location",
            "requirements",
          ]),
          discussionStory:
            item.opens > 1 && day > item.opens
              ? Math.ceil(item.opens / 4)
              : null,
          projectDay: item.opens > 1 ? item.opens : null,
          company: companies.get(item.company_id),
        })),
    ];
    if (student)
      for (const job of listings) {
        for (const key of [
          "policyStory",
          "law",
          "discussionStory",
          "projectDay",
        ])
          Reflect.deleteProperty(job, key);
      }
    if (runs.length)
      return applyMarkets(
        listings as (Offer & (typeof listings)[number])[],
        runs,
        day,
      ).filter(
        (j) => (!id || j.id === id) && (!company || j.company_id === company),
      );
    return listings;
  }
  return { companies, vacancies };
}
export async function vacancies(userId: string, lang: string, id?: string) {
  return (await labor(userId, lang)).vacancies(id);
}
