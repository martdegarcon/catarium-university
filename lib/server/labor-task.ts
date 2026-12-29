import { calendarLabel, courseDate } from "../course-calendar";
import { aventaId } from "./aventa";
import { marketSnapshot } from "./labor";
import type { Offer } from "./market";
import {
  add,
  decimal,
  difference,
  divide,
  format,
  leaders,
  ranking,
  rounded,
  serial,
  type Fraction,
} from "./measure";
import { checksum, type Sources } from "./release-data";

export const laborTask = "labor-01";
export const engineerIds = [
  "564bd655-ff33-48f7-8f21-6afcb73fbdf2",
  "db730def-2f4b-4ac9-8005-4b4d2812a5ce",
] as const;
export class LaborSourceError extends Error {
  constructor(public date: string) {
    super(date);
  }
}
type Listing = Offer & { title: string; company?: { name: string } };
export function activeListings<
  T extends Pick<Offer, "id" | "opens" | "closes">,
>(rows: T[], day: number) {
  const active = new Map<string, T>();
  for (const row of rows) {
    const endExclusive = Number(row.closes) + 1;
    if (row.opens <= day && day < endExclusive && !active.has(row.id))
      active.set(row.id, row);
  }
  return [...active.values()];
}
export function marketDay<T extends Offer>(
  rows: T[],
  day: number,
  company = aventaId,
) {
  const listings = activeListings(rows, day);
  const counts = new Map<string, Fraction>();
  for (const row of listings)
    counts.set(
      row.company_id,
      add(counts.get(row.company_id) ?? decimal(0), decimal(1)),
    );
  const numerator = listings.filter((row) => row.company_id === company).length;
  const denominator = listings.length;
  const share = divide(decimal(numerator), decimal(denominator));
  return {
    listings,
    numerator,
    denominator,
    share: share ? rounded(share, true) : null,
    rank: ranking(counts).get(company) ?? null,
    leaders: leaders(counts),
  };
}
export function compareOffers(rows: Offer[]) {
  const jobs = engineerIds.map((id) =>
    rows.find((j) => j.id === id && j.company_id === aventaId),
  );
  const midpoints = jobs.map((j) =>
    j &&
    Number.isFinite(j.salary_min) &&
    Number.isFinite(j.salary_max) &&
    j.salary_min <= j.salary_max
      ? divide(add(decimal(j.salary_min), decimal(j.salary_max)), decimal(2))
      : null,
  );
  const [base, contract] = midpoints;
  return {
    midpoints,
    delta: base && contract ? difference(contract, base) : null,
  };
}

export async function laborKey(
  sources: Sources,
  start: string,
  group: string,
  variant: number,
  course: number,
  lang: string,
) {
  const t = (ru: string, en: string, zh: string) =>
    lang === "en" ? en : lang === "zh" ? zh : ru;
  const fmt = (n: number | string) => format(n, lang);
  const unavailable = t("н/д", "N/A", "不适用");
  const noListing = t(
    "нет действующего объявления",
    "no active listing",
    "无有效招聘信息",
  );
  const zero = t(
    "рынок пуст",
    "no active listings in the market",
    "市场无有效招聘信息",
  );
  const metrics: {
    label: string;
    value: number | string;
    unit: string;
    numerator: number | string | null;
    denominator: number | string | null;
    source: string;
    date: string;
    reason?: string;
  }[] = [];
  const facts: string[] = [];
  const days = [];
  const statements = [];
  for (const day of [1, 2, 3, 4]) {
    const date = courseDate(start, day);
    // The dated archive edition establishes presence, including a valid empty market.
    const editions = sources.editions.filter((e) => e.id === day && e.labor_id);
    if (
      !["ru", "en", "zh"].every((l) => editions.some((e) => e.language === l))
    )
      throw new LaborSourceError(date);
    const market = await marketSnapshot(
      day,
      variant,
      group,
      lang,
      true,
      course,
    );
    const rows = (await market.vacancies()) as Listing[];
    const {
      listings,
      numerator,
      denominator,
      share,
      rank,
      leaders: ids,
    } = marketDay(rows, day);
    const company = market.companies.get(aventaId);
    if (!company || listings.some((j) => !j.id || !j.company?.name))
      throw new LaborSourceError(date);
    const names = ids.map((id) => market.companies.get(id)?.name);
    const when = calendarLabel(date, lang);
    const archived = listings.map(
      ({
        id,
        title,
        company_id,
        company,
        opens,
        closes,
        salary_min,
        salary_max,
        employment_type,
      }) => ({
        id,
        title,
        company_id,
        employer: String(company!.name),
        opens,
        closes,
        salary_min,
        salary_max,
        employment_type,
      }),
    );
    days.push({
      day,
      date,
      edition: String(editions.find((e) => e.language === lang)?.labor_id),
      revision: checksum(archived),
      listings: archived,
      leaders: ids,
      rank,
      numerator,
      denominator,
    });
    const position = rank ?? unavailable;
    metrics.push({
      source: "vacancies",
      date,
      label: when + " · " + numerator + "/" + denominator + ", %",
      unit: "%",
      value: share ?? unavailable,
      numerator,
      denominator,
      ...(share === null ? { reason: zero } : {}),
    });
    facts.push(
      [
        when,
        t("Место", "Rank", "排名") +
          " " +
          position +
          (rank === null ? " (" + (denominator ? noListing : zero) + ")" : ""),
        ...(ids.length
          ? [t("Лидеры", "Leaders", "领先企业") + " · " + names.join(", ")]
          : []),
      ].join(" · "),
    );
    if (day === 1 || day === 4) {
      if (!Number.isInteger(company.employee_count))
        throw new LaborSourceError(date);
      statements.push({
        id: "F-0" + day,
        date,
        count: Number(company.employee_count),
      });
    }
  }
  const second = days[1];
  const { midpoints, delta } = compareOffers(second.listings);
  const pay = (label: string, raw: Fraction | null, source: string) => {
    metrics.push({
      label: label + ", KAT",
      unit: "KAT",
      date: second.date,
      source,
      value: raw ? rounded(raw) : unavailable,
      numerator: raw ? serial(raw.n) : null,
      denominator: raw ? serial(raw.d) : null,
      ...(!raw ? { reason: noListing } : {}),
    });
  };
  for (const [i, id] of engineerIds.entries()) {
    const row = second.listings.find((j) => j.id === id);
    const type =
      i === 0
        ? t("Постоянная позиция", "Permanent position", "长期岗位")
        : t("Контракт", "Contract", "合同岗位");
    if (row) {
      if (!midpoints[i]) throw new LaborSourceError(second.date);
      facts.push(
        [
          id.slice(0, 8),
          row.title,
          type,
          courseDate(start, row.opens) + " — " + courseDate(start, row.closes),
          fmt(row.salary_min) + "–" + fmt(row.salary_max) + " KAT",
        ].join(" · "),
      );
    }
    pay(
      type + " · " + t("середина диапазона", "range midpoint", "薪资区间中点"),
      midpoints[i],
      id,
    );
  }
  pay(
    t(
      "Контракт минус постоянная позиция",
      "Contract minus permanent position",
      "合同岗位减长期岗位",
    ),
    delta,
    engineerIds.join("/"),
  );
  for (const statement of statements)
    facts.push(
      [
        statement.id,
        calendarLabel(statement.date, lang),
        t("Штат", "Headcount", "在册人数") + " · " + fmt(statement.count),
      ].join(" · "),
    );
  if (statements[0].count === statements[1].count)
    facts.push(
      t(
        "Численность в двух выписках одинакова. Устойчивый рост штата не подтверждён.",
        "The two statements show identical headcounts. Sustained growth is unconfirmed.",
        "两份报表人数相同，无法确认持续扩编。",
      ),
    );
  if (second.listings.some((j) => j.id === engineerIds[1]))
    facts.push(
      t(
        "Контракт показывает временный спрос. Фактическая выплата не подтверждена.",
        "The contract indicates temporary demand. Actual payment is unconfirmed.",
        "合同反映临时用工需求，无法确认实际支付金额。",
      ),
    );
  for (const day of days)
    metrics.push({
      source: "vacancies",
      date: day.date,
      label: calendarLabel(day.date, lang) + " · " + t("место", "rank", "排名"),
      value: day.rank ?? unavailable,
      unit: "rank",
      numerator: day.rank,
      denominator: day.rank === null ? null : 1,
      ...(day.rank === null
        ? { reason: day.denominator ? noListing : zero }
        : {}),
    });
  return {
    labels: metrics.map(
      (m) => m.label + (m.reason ? " (" + m.reason + ")" : ""),
    ),
    display: metrics.map((m) => fmt(m.value)),
    expected: metrics.map((m) => m.value),
    metrics,
    facts,
    ratios: undefined,
    market: days,
    proof: {
      company: aventaId,
      offers: engineerIds,
      statements,
      days: days.map(({ listings, ...rest }) => ({
        ...rest,
        ids: listings.map((j) => j.id),
      })),
      deduplicate: "vacancies.id",
    },
  };
}
export type LaborDay = Awaited<ReturnType<typeof laborKey>>["market"][number];
