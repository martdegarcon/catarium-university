import { courseDate } from "../course-calendar";
import { aventaId } from "./aventa";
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
  total,
  type Fraction,
} from "./measure";
import type { Country, Person } from "./politics-snapshot";
import type { Sources } from "./release-data";

export const countryTask = "country-01";
export const energyId = "7c71d9c8-eae6-569f-a29d-adfd9085d583";
export class CountrySourceError extends Error {}
type PersonRecord = Pick<Person, "uuid" | "education" | "ministries">;
export function educationGroups(people: PersonRecord[], ministry: string) {
  const all = new Set<string>(),
    staff = new Set<string>();
  const universities = new Map<string, { name: string; people: Set<string> }>();
  for (const p of people) {
    all.add(p.uuid);
    if (p.ministries.some((m) => m.is_active && m.ministry_uuid === ministry))
      staff.add(p.uuid);
    for (const e of p.education) {
      const id = e.university_uuid;
      if (!id || e.university?.is_foreign !== false || !e.university.name)
        continue;
      if (!universities.has(id))
        universities.set(id, { name: e.university.name, people: new Set() });
      universities.get(id)!.people.add(p.uuid);
    }
  }
  const counts = new Map<string, Fraction>();
  const groups = new Map<
    string,
    { id: string; name: string; inside: number; outside: number }
  >();
  for (const [id, u] of universities) {
    const inside = [...u.people].filter((p) => staff.has(p)).length;
    if (!inside) continue;
    counts.set(id, decimal(inside));
    groups.set(id, {
      id,
      name: u.name,
      inside,
      outside: u.people.size - inside,
    });
  }
  return {
    staff: staff.size,
    others: all.size - staff.size,
    leaders: leaders(counts).map((id) => groups.get(id)!),
  };
}
type Production = Sources["production"][number];
type Item = {
  revision: number;
  company: string;
  amount: Fraction;
  partners: Map<string, string>;
};
export function productionMonth(
  rows: Production[],
  start: string,
  day: number,
) {
  const month = courseDate(start, day).slice(0, 7);
  const records = new Map<string, Item>();
  const active = new Map<string, { revision: number; rows: Production[] }>();
  for (const r of rows) {
    const date = Number(r.day);
    if (!Number.isInteger(date) || date < 1)
      throw new CountrySourceError("production.day");
    if (date > day || courseDate(start, date).slice(0, 7) !== month) continue;
    const id = String(r.id ?? "");
    const revision = Number(r.revision ?? date);
    if (!id || !Number.isSafeInteger(revision))
      throw new CountrySourceError("production.id");
    const prev = active.get(id);
    if (!prev || prev.revision < revision)
      active.set(id, { revision, rows: [r] });
    else if (prev.revision === revision) prev.rows.push(r);
  }
  for (const [id, { revision, rows: current }] of active)
    for (const r of current) {
      if (r.period != null && r.period !== month)
        throw new CountrySourceError("production.period");
      if (r.currency != null && r.currency !== "KAT")
        throw new CountrySourceError("production.currency");
      const company = String(r.company_id ?? "");
      if (!company) throw new CountrySourceError("production.company_id");
      if (
        r.funding == null ||
        !Number.isFinite(Number(r.funding)) ||
        Number(r.funding) < 0 ||
        String(r.funding).trim() === ""
      )
        throw new CountrySourceError("production.funding");
      const amount = decimal(String(r.funding));
      if (!records.has(id))
        records.set(id, { company, revision, amount, partners: new Map() });
      const record = records.get(id)!;
      if (
        record.company !== company ||
        difference(record.amount, amount).n !== BigInt(0)
      )
        throw new CountrySourceError("production.revision");
      if (r.partner_id && r.relation)
        record.partners.set(String(r.partner_id), String(r.relation));
    }
  const sums = new Map<string, Fraction>();
  for (const r of records.values())
    sums.set(r.company, add(sums.get(r.company) ?? decimal(0), r.amount));
  return {
    month,
    records,
    sums,
    places: ranking(sums),
    sum: total([...sums.values()]),
  };
}
export function countryKey(
  country: Country,
  sources: Pick<Sources, "production" | "companies">,
  origin: string,
  day: number,
  lang: string,
) {
  const t = (ru: string, en: string, zh: string) =>
    lang === "en" ? en : lang === "zh" ? zh : ru;
  const fmt = (n: number | string) => format(n, lang);
  const companies = new Map(
    sources.companies.map((c) => [
      String(c.id),
      String(c["name_" + lang] ?? c.name ?? ""),
    ]),
  );
  if (
    !country.ministries.some((m) => m.uuid === energyId) ||
    !country.people.length
  )
    throw new CountrySourceError("ministries");
  const edu = educationGroups(country.people, energyId);
  const production = productionMonth(sources.production, origin, day);
  const { sum, sums, places, records, month } = production;
  const amount = sums.get(aventaId),
    name = companies.get(aventaId);
  const own = [...records].filter(([, r]) => r.company === aventaId);
  if (!amount || !name || [...sums.keys()].some((id) => !companies.get(id)))
    throw new CountrySourceError("production");
  const partners = new Set<string>();
  for (const [, r] of own)
    for (const [id, relation] of r.partners) {
      if (!companies.get(id))
        throw new CountrySourceError("production.partner_id");
      const role =
        relation === "Перевозка нефти"
          ? t(relation, "Oil transportation", "石油运输")
          : relation;
      partners.add(companies.get(id) + " · " + role);
    }
  if (!partners.size) throw new CountrySourceError("production.relation");
  const facts: string[] = [],
    metrics: {
      label: string;
      value: number | string;
      unit: string;
      numerator: number | string | null;
      denominator: number | string | null;
      source: string;
      reason?: string;
      scope: string;
    }[] = [];
  const unavailable = t("н/д", "N/A", "不适用");
  const zeroReason = t("нулевой знаменатель", "zero denominator", "分母为零");
  const percent = (
    label: string,
    n: number,
    d: number,
    id: string,
    scope: string,
  ) => {
    const raw = divide(decimal(n), decimal(d));
    metrics.push({
      label: label + " · " + n + "/" + d + ", %",
      value: raw ? rounded(raw, true) : unavailable,
      numerator: n,
      denominator: d,
      unit: "%",
      source: id,
      scope,
      ...(!raw ? { reason: zeroReason } : {}),
    });
    return raw;
  };
  const staff = t(
      "Сотрудники Минэнерго",
      "Energy ministry staff",
      "能源部现职人员",
    ),
    other = t("Остальные политики", "Other politicians", "其他政治人物");
  facts.push(staff + " · " + edu.staff + " / " + other + " · " + edu.others);
  if (!edu.leaders.length) {
    const reason = !edu.staff
      ? zeroReason
      : t(
          "Лидер не определён. В группе нет записей об отечественных вузах.",
          "No leader. No domestic university is recorded for the group.",
          "该组没有国内高校记录，无法确定第一名。",
        );
    facts.push(staff + " · " + unavailable + " (" + reason + ")");
    metrics.push({
      label: staff + ", %",
      value: unavailable,
      numerator: null,
      denominator: edu.staff,
      source: energyId,
      scope: "active/" + energyId,
      unit: "%",
      reason,
    });
  }
  for (const u of edu.leaders) {
    const prefix =
      u.name +
      (edu.leaders.some((other) => u.id !== other.id && u.name === other.name)
        ? " (" + u.id + ")"
        : "") +
      " · ";
    const inside = percent(
      prefix + staff,
      u.inside,
      edu.staff,
      u.id,
      "active/" + energyId,
    );
    const outside = percent(
      prefix + other,
      u.outside,
      edu.others,
      u.id,
      "complement/" + energyId,
    );
    const diff = inside && outside ? difference(inside, outside) : null;
    metrics.push({
      label: prefix + t("Разность, п. п.", "Difference, pp", "差值，百分点"),
      source: u.id,
      scope: "active − complement",
      unit: "pp",
      numerator: diff ? serial(diff.n) : null,
      denominator: diff ? serial(diff.d) : null,
      value: diff ? rounded(diff, true) : unavailable,
      ...(!diff ? { reason: zeroReason } : {}),
    });
  }
  const amountMetric = (label: string, value: Fraction, source: string) =>
    metrics.push({
      label: label + ", KAT",
      value: rounded(value),
      unit: "KAT",
      numerator: serial(value.n),
      denominator: serial(value.d),
      source,
      scope: month,
    });
  amountMetric(
    t("Всего за месяц", "Monthly total", "月度总额"),
    sum,
    "production",
  );
  amountMetric(name, amount, aventaId);
  metrics.push({
    label: name + t(" · место", " · rank", " · 排名"),
    value: places.get(aventaId)!,
    unit: "rank",
    numerator: places.get(aventaId)!,
    denominator: 1,
    source: aventaId,
    scope: month,
  });
  const share = divide(amount, sum);
  metrics.push({
    label: name + t(" · доля, %", " · share, %", " · 占比，%"),
    value: share ? rounded(share, true) : unavailable,
    unit: "%",
    numerator: serial(amount.n * sum.d),
    denominator: serial(sum.n * amount.d),
    source: aventaId,
    scope: month,
    ...(!share ? { reason: zeroReason } : {}),
  });
  facts.push(
    t("Первое место", "First place", "第一名") +
      " · " +
      leaders(sums)
        .map((id) => companies.get(id))
        .join(", "),
    ...partners,
  );
  facts.push(
    t(
      "Финансирование производства не раскрывает источник денег. Связь с образованием и решение о выделении бюджетных средств не установлены. Реестра найма выпускников нет.",
      "Production funding does not identify its source. Neither a link to education nor a budget allocation decision is established. There is no graduate hiring register.",
      "生产资金数据未注明资金来源，无法据此确定与教育背景的联系或是否有财政拨款决定。没有毕业生招聘登记。",
    ),
  );
  const labels = metrics.map((m) =>
    m.reason ? m.label + " (" + m.reason + ")" : m.label,
  );
  return {
    labels,
    expected: metrics.map((m) => m.value),
    display: metrics.map((m) => fmt(m.value)),
    facts,
    metrics,
    proof: {
      version: 2,
      ministry: energyId,
      universities: edu.leaders.map((u) => u.id),
      production: own.map(([id]) => id),
      date: courseDate(origin, day),
      month,
      deduplicate: ["person_id/university_id", "production.id"],
    },
  };
}
