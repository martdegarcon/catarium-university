import { registryLabel } from "@/lib/registry-label";
import type { PoolClient } from "pg";
import type { Dataset, Fields, Scope, Sheet } from "../course-exchange";
import { languages, columns, usesDayRange } from "../course-exchange";
import { courseDate, calendarLabel } from "../course-calendar";
import { leaderProfiles } from "../opinion-leaders";
import { lines, references, group } from "./course-revision";
import { cases } from "./homework-catalog";
import { pressFor } from "./press";
import { headline, report } from "./news-copy";
import { laborCopy } from "./crisis";
import { semesterPosts } from "./exchange-posts";
import { aventaId, quoteV1 } from "./aventa";
import translations from "./exchange-production.json";
import { semesterVariant } from "./semester-variant";
import { editionSpeakers } from "./course-delivery";
import type { Publication } from "./proceedings";
import { marketAt } from "./market";
import { uuid } from "./world-id.mjs";

export const fieldTypes: Record<
  string,
  Record<string, "id" | "number" | "money">
> = {
  people: { uuid: "id", children: "number", is_married: "id", gender: "id" },
  parties: { uuid: "id", numbers: "number" },
  companies: {
    id: "id",
    employee_count: "number",
    average_salary: "money",
    net_profit: "money",
    balance: "money",
  },
  vacancies: {
    id: "id",
    company_id: "id",
    salary_min: "money",
    salary_max: "money",
    employment_type: "id",
  },
  production: {
    id: "id",
    company_id: "id",
    volume: "number",
    funding: "money",
    partner_id: "id",
  },
  education: { person_id: "id", university_id: "id" },
  news: { id: "id", day: "number", author_id: "id" },
};
function translated(column: string, values: readonly string[]) {
  return Object.fromEntries(
    languages.map((lang, i) => [column + "_" + lang, values[i]]),
  );
}
function product(value: string) {
  const copy: Record<string, string[]> = translations;
  return [value, ...(copy[value] ?? [value, value])];
}
const closed = [
  [
    "University shares and comparison groups",
    "高校占比和对比组",
    "Verify active affiliations and unique person–university pairs.",
    "核实当前任职关系和不重复的人员与高校组合。",
  ],
  [
    "Funding rank, share and partner role",
    "资金排名、占比和合作伙伴角色",
    "Check one month’s totals and evidence for a link with education.",
    "核对同一个月的总额及其与教育相关的证据。",
  ],
  [
    "First crew claim and participants’ positions",
    "关于团队的最早推测及各方立场",
    "Compare authors and dates. Distinguish claims from confirmed information.",
    "对比作者与日期，区分推测和已证实的信息。",
  ],
  [
    "Meeting decision",
    "会议决定",
    "Compare the decision with the student’s conclusions.",
    "将决定与学生的结论对照。",
  ],
  [
    "Daily share and rank",
    "每日占比和排名",
    "Compare company and market listing counts on the same date.",
    "核对同一天的企业和市场招聘数量。",
  ],
  [
    "Two offers and workforce changes",
    "两个岗位的条件及人员变动",
    "Compare pay midpoints and evidence of hiring.",
    "对比工资区间中点并核实招聘结论的依据。",
  ],
];
export type State = Awaited<ReturnType<typeof group>>;
export function interval(
  sheet: Sheet,
  row: Fields,
  origin: string,
): [number, number] {
  if (sheet === "Production") {
    const month = row.period_start.slice(0, 7);
    const start = Date.parse(month + "-01T00:00:00Z");
    if (!Number.isFinite(start)) return [NaN, NaN];
    const d = new Date(start);
    d.setUTCMonth(d.getUTCMonth() + 1);
    const zero = Date.parse(origin);
    return [(start - zero) / 86400000 + 1, (+d - zero) / 86400000];
  }
  if (!usesDayRange(sheet)) return [1, 180];
  if (row.first_day) return [+row.first_day, +(row.last_day || 180)];
  return [+row.day, +row.day];
}
export function filterPeriod(rows: Dataset, s: Scope, origin: string) {
  const result = { ...rows };
  for (const sheet of Object.keys(rows) as Sheet[]) {
    result[sheet] = rows[sheet].filter((row) => {
      const [start, end] = interval(sheet, row, origin);
      return start <= s.to_day && end >= s.from_day;
    });
  }
  return result;
}
export async function baseline(
  c: PoolClient,
  state: {
    material: State["material"];
    g: { origin: string; snapshot: import("./politics-snapshot").Country };
  },
) {
  const { g, material } = state;
  const rows: Dataset = {
    News: [],
    LaborNews: [],
    Posts: [],
    Jobs: [],
    Production: [],
    Companies: [],
    Tasks: [],
    Metrics: [],
    Facts: [],
    References: [],
  };
  function add(sheet: Sheet, data: Fields) {
    rows[sheet].push(
      Object.fromEntries(columns(sheet).map((k) => [k, String(data[k] ?? "")])),
    );
  }
  function ref(type: string, id: string, labels: string[], from = 1, to = 180) {
    add("References", {
      id,
      type,
      valid_from: String(from),
      valid_to: String(to),
      ...translated("label", labels),
    });
  }
  for (const [type, id, name] of references(g.snapshot, material))
    if (type !== "role")
      ref(type, id, [
        name,
        registryLabel(name, "en"),
        registryLabel(name, "zh"),
      ]);
  for (const v of (
    await c.query(
      "select id,name_ru,name_en,name_zh,employee_count,average_salary,authorized_capital,net_profit,balance from campus.companies order by id",
    )
  ).rows) {
    ref("company", v.id, [v.name_ru, v.name_en, v.name_zh]);
    add("Companies", {
      ...v,
      ...Object.fromEntries(
        ["average_salary", "authorized_capital", "net_profit", "balance"].map(
          (k) => [k, String(Number(v[k]))],
        ),
      ),
      currency: "KAT",
    });
  }
  for (const [id, labels] of Object.entries({
    reporter: ["Корреспондент", "Reporter", "记者"],
    editorial: ["Редакция", "Newsroom", "编辑部"],
    company: ["АВЕНТА", "Aventa", "阿文塔"],
    local: ["Жители Катариума", "Residents of Catarium", "当地居民"],
    "speaker-3": ["Выступающий за день 3", "Day 3 speaker", "第3天发言人"],
    "speaker-4": ["Выступающий за день 4", "Day 4 speaker", "第4天发言人"],
  }))
    ref(
      "role",
      id,
      labels,
      id === "speaker-3" ? 3 : id === "speaker-4" ? 4 : 1,
      id.startsWith("speaker-") ? 8 : 180,
    );
  for (const v of leaderProfiles(material.editorial))
    ref(
      "role",
      v.id,
      languages.map((l) => v.name[l]),
    );
  for (const [id, d] of Object.entries(material.Documents))
    ref(
      "document",
      id,
      languages.map((l) => d[l].title),
      d.day,
    );
  ref(
    "fact",
    "vessel",
    ["Тариф судна, KAT", "Vessel rate, KAT", "船舶费率，KAT"],
    5,
  );
  ref("fact", "date", ["Дата публикации", "Publication date", "发布日期"]);
  ref(
    "fact",
    "vacancy-count",
    [
      "Объявления АВЕНТЫ за день 2",
      "Aventa listings on day 2",
      "第2天招聘数量",
    ],
    2,
  );
  ref(
    "fact",
    "closing",
    ["Конец приёма заявок", "Application deadline", "申请截止日期"],
    2,
  );
  ref("filter", "aventa", ["Компания АВЕНТА", "Company Aventa", "阿文塔公司"]);
  ref("filter", "domestic", [
    "Отечественные вузы",
    "Domestic universities",
    "国内高校",
  ]);
  for (const [id, labels] of Object.entries({
    count: ["Количество", "Count", "数量"],
    rank: ["Место", "Rank", "排名"],
    id: ["Идентификатор", "Identifier", "标识符"],
    KAT: ["KAT", "KAT", "KAT"],
    "%": ["Доля, %", "Share, %", "占比，%"],
  }))
    ref("metric_unit", id, labels);
  for (const [source, fields] of Object.entries(fieldTypes))
    for (const field of Object.keys(fields)) {
      const name = source + "." + field;
      ref("field", name, [name, name, name]);
    }
  for (const line of lines(material)) {
    const { kind, id, choice, day, role } = line;
    const entry = material[kind][id];
    const body = languages.map((l) =>
      line[l].body
        .replaceAll("{date}", "{{fact:closing}}")
        .replaceAll("{count}", "{{fact:vacancy-count}}"),
    );
    add(kind, {
      id: choice ? id + "#" + (choice + 1) : id,
      day: String(day),
      kind: kind === "News" ? "main" : "post",
      author_role: role,
      object_type: "company",
      object_id: entry.object_id,
      ...translated(
        "title",
        languages.map((l) => (line.kind === "News" ? line[l].title : "")),
      ),
      ...translated("body", body),
      fact_ids: body[0].includes("{{fact:closing}}")
        ? "closing"
        : body[0].includes("{{fact:vacancy-count}}")
          ? "vacancy-count"
          : "",
    });
  }
  const articles = (
    await c.query(
      "select id,company_id,language,content,labor_title,labor_content from campus.editions order by id,language",
    )
  ).rows;
  const editions = new Map(articles.map((n) => [n.id + "/" + n.language, n]));
  for (const n of articles) {
    if (n.language !== "ru") continue;
    add("LaborNews", {
      id: String(n.id),
      day: String(n.id),
      kind: "labor",
      author_role: "company",
      object_type: "company",
      object_id: n.company_id,
      ...translated(
        "title",
        languages.map((l) => editions.get(n.id + "/" + l)!.labor_title),
      ),
      ...translated(
        "body",
        languages.map((l) =>
          laborCopy(n.id, l, editions.get(n.id + "/" + l)!.labor_content, []),
        ),
      ),
    });
    if (n.id <= 4) continue;
    add("News", {
      id: String(n.id),
      day: String(n.id),
      kind: "main",
      author_role: "reporter",
      object_type: "company",
      object_id: n.company_id,
      ...translated(
        "title",
        languages.map((l) => headline(n.id, l)),
      ),
      ...translated(
        "body",
        languages.map((l) =>
          report(n.id, l, editions.get(n.id + "/" + l)!.content),
        ),
      ),
    });
  }
  const press = languages.map(
    (l) => new Map(pressFor(l).map((p) => [p.id, p])),
  );
  const companies = new Map(rows.Companies.map((r) => [r.name_ru, r.id]));
  const authors = new Set<string>();
  for (const n of press[0].values()) {
    const articles = press.map((m) => m.get(n.id)!);
    const author = uuid("reporter/" + n.author);
    if (!authors.has(author)) {
      ref(
        "author",
        author,
        articles.map((a) => a.author),
      );
      authors.add(author);
    }
    add("News", {
      id: String(n.id),
      kind: "background",
      day: String(n.day_number),
      author_id: author,
      object_type: n.company ? "company" : "",
      object_id: n.company ? companies.get(n.company)! : "",
      ...translated(
        "title",
        articles.map((a) => a.title),
      ),
      ...translated(
        "body",
        articles.map((a) => a.content),
      ),
    });
  }
  for (const j of (
    await c.query("select * from campus.vacancies order by opens,id")
  ).rows)
    add("Jobs", {
      ...j,
      salary_min: String(Number(j.salary_min)),
      salary_max: String(Number(j.salary_max)),
      description_ru: j.description_ru ?? j.description,
      location_ru: j.location_ru ?? j.location,
      ...translated(
        "requirements",
        languages.map((l) =>
          (j[l === "ru" ? "requirements" : "requirements_" + l] ?? []).join(
            "\n",
          ),
        ),
      ),
      employment: j.employment_type === "contract" ? "project" : "regular",
      first_day: j.opens,
      last_day: j.closes,
      currency: "KAT",
    });
  rows.News.sort((a, b) => +a.day - +b.day || +a.id - +b.id);
  await semesterPosts(c, rows, add, ref);
  const units = new Set<string>();
  for (const p of (
    await c.query("select * from campus.production order by day,id")
  ).rows) {
    if (p.unit) units.add(p.unit);
    add("Production", {
      ...p,
      period_start: courseDate(g.origin, p.day).slice(0, 7) + "-01",
      ...translated("product", product(p.product)),
      ...translated("relation", product(p.relation ?? "")),
      volume: p.quantity == null ? "" : String(Number(p.quantity)),
      funding: p.funding == null ? "" : String(Number(p.funding)),
      currency: "KAT",
    });
  }
  for (const unit of units) ref("unit", unit, [unit, unit, unit]);
  const factory = rows.Production.find((r) => r.company_id === aventaId)!;
  const job = rows.Jobs.find(
    (r) => r.company_id === aventaId && r.first_day === "2",
  )!;
  const links = [
    ["References", "domestic", 10],
    ["Production", factory.id, 10],
    ["Posts", "mark-berezin-2", 2],
    ["News", "4", 4],
    ["Jobs", job.id, 2],
    ["Documents", "F-04", 4],
  ] as const;
  for (const [i, t] of cases.entries()) {
    add("Tasks", {
      id: t.id,
      first_day: String(t.firstDay),
      last_day: String(t.lastDay),
      submission_mode: "single_pdf",
      ...translated("title", t.title),
      ...translated("prompt", t.prompt),
    });
    for (const [j, f] of t.facts.entries()) {
      const ix = i * 2 + j,
        [en, zh, exEn, exZh] = closed[ix],
        [source_type, source_id, day] = links[ix];
      add("Facts", {
        id: "fact-" + (ix + 1),
        task_id: t.id,
        source_type,
        source_id,
        day: String(day),
        ...translated("statement", [f.statement, en, zh]),
        ...translated("explanation", [f.explanation, exEn, exZh]),
      });
    }
  }
  add("Metrics", {
    id: "funding",
    task_id: "country-01",
    operation: "sum",
    source: "production",
    field: "funding",
    group_by: "company_id",
    day: "10",
    unit: "KAT",
  });
  for (let i = 1; i <= 4; i++)
    add("Metrics", {
      id: "share-" + i,
      task_id: "labor-01",
      operation: "share",
      source: "vacancies",
      filter_id: "aventa",
      day: String(i),
      unit: "%",
    });
  return rows;
}

export async function variables(
  c: PoolClient,
  state: State,
  rows: Dataset,
  assignment?: string,
) {
  const { g, material } = state;
  const a = (
    await c.query(
      "select variant_no,signature,changes from study_assignments where group_id=$1 and ($2::uuid is null or id=$2) order by variant_no limit 1",
      [g.id, assignment ?? null],
    )
  ).rows[0];
  if (assignment && !a) throw Error("Unavailable course assignment");
  const variant = a?.variant_no ?? 0;
  const people = a
    ? semesterVariant(g.snapshot, a, g.personnel_version, g.course_version)
    : null;
  const responses = (
    await c.query(
      "select * from campus.responses where language='ru' order by day",
    )
  ).rows as Publication[];
  const speaker = editionSpeakers(
    { countryAt: (d) => people?.at(d).country ?? g.snapshot, variant },
    responses,
  );
  const jobs = rows.Jobs.filter(
    (j) =>
      j.company_id === aventaId &&
      +j.first_day <= 2 &&
      +(j.last_day || 180) >= 2,
  );
  const latest = jobs
    .filter((j) => j.first_day === "2")
    .sort((x, y) => x.id.localeCompare(y.id));
  const end = Number(latest[variant % latest.length]?.last_day || 180);
  const refs = new Map(rows.References.map((r) => [r.id, r]));
  const quotes = quoteV1(variant, material.Facts.quote);
  function value(
    type: string,
    id: string,
    day: number,
    l: (typeof languages)[number],
  ) {
    if (type === "role") {
      if (id.startsWith("speaker-")) return speaker(id)?.name;
      if (id === "reporter") return material.News["1"][l].author;
      return refs.get(id)?.["label_" + l];
    }
    if (id === "date" || id === "closing")
      return calendarLabel(courseDate(g.origin, id === "date" ? day : end), l);
    if (id === "vacancy-count") return String(jobs.length);
    if (id === "vessel") return String(quotes.vessel);
    const [key, field] = id.split(".");
    const job = rows.Jobs.find((v) => v.id === key);
    if (job && field === "title") return job["title_" + l];
    if (job && field === "closing")
      return calendarLabel(courseDate(g.origin, +(job.last_day || 180)), l);
    if (job && (field === "salary_min" || field === "salary_max")) {
      const v = marketAt(
        day,
        variant,
        [],
      )({
        id: key,
        company_id: job.company_id,
        opens: +job.first_day,
        closes: +(job.last_day || 180),
        salary_min: +job.salary_min,
        salary_max: +job.salary_max,
        employment_type: job.employment,
      });
      return String(v[field]);
    }
  }
  return { variant, value };
}
