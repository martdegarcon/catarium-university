import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import type { PoolClient, Pool } from "pg";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { db } from "./db";
import type { Country, Person } from "./politics-snapshot";
import type { press } from "./press";
import type { Datasets } from "./mixed";
import type { Row as BuilderRow } from "./builder-data";

import { courseAt, baseCourse, type Pilot } from "./course-data";
export const archiveCookie = "catarium_work";
export const languages = ["ru", "en", "zh"] as const;
export class MissingEdition extends Error {}
export function checksum(input: unknown) {
  // Object order changes on a round trip through jsonb. Array order is significant.
  return createHash("sha256")
    .update(
      JSON.stringify(input, (_, v) =>
        v && typeof v === "object" && !Array.isArray(v)
          ? Object.fromEntries(
              Object.keys(v)
                .sort()
                .map((k) => [k, v[k]]),
            )
          : v,
      ),
    )
    .digest("hex");
}
type Row = Record<string, unknown>;
export type Sources = {
  groupNews?: import("../news-import").PublishedNews;
  authored?: import("./scenario-rules").Scenario[];
  pilot?: Pilot;
  country: Country;
  dataset: Datasets | BuilderRow[] | null;
  press: typeof press;
  scenarios: {
    starts: number;
    ends: number;
    scenario: string;
    group_id: string;
  }[];
  news: Row[];
  editions: Row[];
  coverage: Row[];
  responses: Row[];
  results: Row[];
  companies: Row[];
  vacancies: Row[];
  production: Row[];
};
export type Manifest = Record<string, string>;
export async function capture(
  c: PoolClient,
  group: string,
  last: number,
  country: Country,
  dataset: Sources["dataset"],
) {
  const { pressFor } = await import("./press");
  const {
    rows: [record],
  } = await c.query(
    `select
 (select jsonb_agg(v order by id) from campus.companies v) companies,
 (select jsonb_agg(v order by id) from campus.vacancies v where opens<=$1) vacancies,
 (select jsonb_agg(to_jsonb(v)||jsonb_build_object('funding',v.funding::text) order by id) from campus.production v where day<=$1) production,
 (select jsonb_agg(v order by id,language) from campus.news v where id<=$1) news,
 (select jsonb_agg(v order by id,language) from campus.editions v where id<=$1) editions,
 (select jsonb_agg(v order by event_id,language,desk) from campus.coverage v where event_id<=$1) coverage,
 (select jsonb_agg(v order by day,language) from campus.responses v where day<=$1) responses,
 (select jsonb_agg(v order by day,language) from campus.results v where day<=$1) results,
 (select jsonb_agg(v order by starts,scenario) from scenario_crises v where group_id=$2 and starts<=$1) scenarios`,
    [last, group],
  );
  for (const key in record) record[key] ??= [];
  const sources: Sources = {
    ...record,
    pilot: await courseAt(c, group, last),
    country,
    dataset: dataset ?? null,
    press: languages.flatMap((lang) =>
      pressFor(lang).filter((p) => p.day_number <= last),
    ),
  };
  const plan = (await (await import("./group-news")).newsEdition(c, group))
    .plan;
  if (plan) sources.groupNews = plan;
  const authored = await (
    await import("./scenario-runtime")
  ).readRuns(c, group, last);
  if (authored.length) sources.authored = authored;
  if (sources.pilot?.deliveries) {
    const { materialRows, latest } = await import("./course-delivery");
    const live = latest(sources.pilot, last);
    if (live)
      sources.production = materialRows(
        sources.production,
        live,
        "production",
      ).filter((r) => Number(r.day) <= last);
  }
  const hashes = Object.fromEntries(
    Object.entries(sources).map(([k, v]) => [k, checksum(v)]),
  );
  return { sources, hashes };
}
export async function saveSources(
  c: PoolClient,
  work: string,
  last: number,
  sources: Sources,
  hashes: Manifest,
) {
  await storeSourceRows(c, last, sources, hashes);
  await c.query(
    "insert into release_input select $1,key,value from jsonb_each_text($2)",
    [work, hashes],
  );
}
export async function storeSourceRows(
  c: PoolClient,
  last: number,
  sources: Sources,
  hashes: Manifest,
) {
  const items = Object.entries(sources).map(([name, content]) => ({
    name,
    content,
    hash: hashes[name],
  }));
  await c.query(
    `insert into release_source(source_type,source_id,revision,day,languages,checksum,content)
 select name,name||'/'||hash,hash,$1,$2,hash,coalesce(content,'null'::jsonb)
 from jsonb_to_recordset($3) x(name text,hash text,content jsonb) order by name on conflict do nothing`,
    [last, languages, JSON.stringify(items)],
  );
}
export async function loadSources(
  c: PoolClient | Pool,
  work: string,
  hashes: Manifest,
): Promise<Sources> {
  const { rows } = await c.query(
    `select s.source_type,s.checksum,s.content from jsonb_each_text($2) h join release_source s on s.source_type=h.key and s.checksum=h.value
     where exists(select from release_input i where i.homework_id=$1 and i.source_type=h.key and i.checksum=h.value)
        or exists(select from homework_data_edition e where e.homework_id=$1 and e.manifest->'hashes'=$2::jsonb)`,
    [work, hashes],
  );
  if (
    !hashes ||
    !rows.length ||
    rows.length !== Object.keys(hashes).length ||
    rows.some(
      (r) =>
        hashes[r.source_type] !== r.checksum ||
        checksum(r.content) !== r.checksum,
    )
  )
    throw new MissingEdition();
  return Object.fromEntries(
    rows.map((r) => [r.source_type, r.content]),
  ) as Sources;
}
// Call after the caller has authorized this specific work and enrolment.
export async function savedInputs(
  c: Pool | PoolClient,
  work: string,
  assignment: string,
) {
  const {
    rows: [release],
  } = await c.query(
    `select coalesce(e.manifest,r.versions) versions,t.rules,v.changes,v.signature,v.variant_no from homework_release r
 join template_version t on (r.template_id,r.revision)=(t.template_id,t.revision)
 left join release_variant v on v.homework_id=r.homework_id and v.assignment_id=$2
 left join homework_data_edition e on e.homework_id=r.homework_id and e.version=v.input_version
 where r.homework_id=$1`,
    [work, assignment],
  );
  if (!release) return null;
  if (!release.signature) throw new MissingEdition();
  const sources = await loadSources(c, work, release.versions.hashes);
  return {
    snapshot: sources.country,
    dataset: sources.dataset,
    definition: release.rules.definition,
    changes: release.changes,
    signature: release.signature,
    variant_no: release.variant_no,
    course_version: release.versions.rules.course,
    personnel_version: release.versions.personnel,
  };
}
type Context = {
  sources: Sources;
  work: string;
  day: number;
  first: number;
  last: number;
  origin: string;
  version: number;
  course: number;
  student: string;
  group: string;
  assignment: string;
  variant_no: number;
  changes: Person[];
  signature: string;
};
export async function openEdition(
  student: string,
  work: string,
  day: number,
): Promise<Context | null> {
  const {
    rows: [r],
  } = await db().query(
    `select v.variant_no,v.changes,v.signature,v.assignment_id,v.group_id,coalesce(e.manifest,h.versions) versions,h.homework_id from homework_release h
 join release_variant v using(homework_id,group_id) join study_assignments a on a.id=v.assignment_id
 left join homework_data_edition e on e.homework_id=h.homework_id and e.version=v.input_version
 where h.homework_id=$1 and a.student_id=$2 and h.revision is not null and v.input_version=coalesce(e.manifest,h.versions)->>'input'
 and not exists(select from course_locks where work=h.homework_id and assignment=a.id)`,
    [work, student],
  );
  if (
    !r ||
    !Number.isInteger(day) ||
    day < r.versions.first ||
    day > r.versions.last
  )
    return null;
  const { origin, personnel, first, last, rules, hashes } = r.versions;
  const sources = await loadSources(db(), work, hashes);
  return {
    student,
    work,
    day,
    origin,
    first,
    last,
    version: personnel,
    course: rules.course,
    assignment: r.assignment_id,
    group: r.group_id,
    variant_no: r.variant_no,
    changes: r.changes,
    signature: r.signature,
    sources,
  };
}
const requests = new WeakMap<object, Promise<Context | null>>();
export async function readingEdition() {
  if (!process.env.NEXT_RUNTIME || building.getStore()) return null;
  const jar = await cookies();
  const value = jar.get(archiveCookie)?.value;
  if (!value) return null;
  let promise = requests.get(jar);
  if (!promise) {
    promise = (async () => {
      const session = await getServerSession(authOptions);
      const parts = /^([0-9a-f-]{36})\.(\d{1,3})\.([0-9a-f-]{36})$/.exec(value);
      if (
        !parts ||
        session?.user.role !== "student" ||
        parts[3] !== session.user.id
      )
        return null;
      return openEdition(session.user.id, parts[1], Number(parts[2]));
    })();
    requests.set(jar, promise);
  }
  return promise;
}
// An issuance or rebuild reads its own revision even when there is no HTTP request.
const building = new AsyncLocalStorage<{
  sources: Sources;
  c: PoolClient;
  tail: Promise<unknown>;
}>();
export function inEdition<T>(
  sources: Sources,
  c: PoolClient,
  fn: () => Promise<T>,
) {
  return building.run({ sources, c, tail: Promise.resolve() }, fn);
}
export async function frozenSources() {
  return building.getStore()?.sources ?? (await readingEdition())?.sources;
}
export async function readingCourse(
  group: string | undefined,
  day: number,
  userId?: string,
  view: "course" | "media" = "course",
) {
  const sources = await frozenSources();
  // The read-only reference database for regression tests predates course revisions.
  if (
    !process.env.NEXT_RUNTIME &&
    group &&
    !sources &&
    (
      await db().query(
        "select current_setting('transaction_read_only')='on' and to_regclass('public.course_revision') is null as legacy",
      )
    ).rows[0].legacy
  )
    return baseCourse;
  if (!group && !sources) {
    const { readSettings } = await import("./catalog-runtime");
    const settings = await readSettings(db());
    if (!settings.editorial && !settings.delivery) return baseCourse;
    const shared = await courseAt(db(), null, day);
    if (!shared.deliveries?.length) return shared;
    const country = await (await import("./politics-snapshot")).snapshot(db());
    return (await import("./course-delivery")).personalCourse(
      shared,
      { variant: 0, countryAt: () => country },
      day,
    );
  }
  const p = sources
    ? (sources.pilot ?? baseCourse)
    : await courseAt(db(), group!, day);
  if (!p.deliveries?.length || !userId) return p;
  const state = await (
    await import("./politics")
  ).politicalState(userId, undefined, view);
  if (!state?.countryAt || state.groupId !== group) throw new MissingEdition();
  return (await import("./course-delivery")).personalCourse(
    p,
    { countryAt: state.countryAt, variant: state.variant },
    day,
  );
}
export type Live = { day: number; lang?: string; course: Pilot };
export async function scopedRows(
  group: string | undefined,
  day: number,
  lang: string,
  sql: string,
  values: unknown[],
) {
  if (!group) return courseRows(sql, values);
  const saved = await frozenSources();
  // Read-only pre-migration fixtures used by the original calculation scripts.
  if (
    !saved &&
    !(
      await db().query(
        "select to_regclass('public.course_delivery') as installed",
      )
    ).rows[0].installed
  )
    return courseRows(sql, values);
  return courseRows(sql, values, undefined, {
    day,
    lang,
    course: saved
      ? (saved.pilot ?? baseCourse)
      : await courseAt(db(), group, day),
  });
}
const tables = [
  "news",
  "editions",
  "coverage",
  "responses",
  "results",
  "companies",
  "vacancies",
  "production",
  "scenarios",
] as const;
export async function courseRows(
  sql: string,
  values: unknown[] = [],
  client: PoolClient | Pool = building.getStore()?.c ?? db(),
  live?: Live,
) {
  const data = await frozenSources();
  const edition = live?.course.deliveries?.find((v) => v.day <= live.day);
  if (!data && !edition) return (await client.query(sql, values)).rows;
  const changed: Partial<
    Record<"production" | "vacancies" | "companies", Row[]>
  > = {};
  if (edition) {
    const { materialRows } = await import("./course-delivery");
    for (const name of ["production", "vacancies", "companies"] as const)
      if (
        sql.includes("campus." + name) &&
        (name !== "companies" ||
          edition.changes.some((ch) => ch.sheet === "Companies"))
      ) {
        const original = data
          ? data[name]
          : (
              await client.query(
                "select to_jsonb(v) item from campus." + name + " v",
              )
            ).rows.map((r) => r.item);
        changed[name] = materialRows(original, edition, name, live?.lang);
      }
  }
  const results =
    data?.results ??
    (changed.companies && sql.includes("campus.companies_at")
      ? (
          await client.query(
            "select day,company_id,language,pay_delta,profit_delta from campus.results where language='ru'",
          )
        ).rows
      : []);
  const args = values.slice();
  // Keep the same filters, joins and pagination. Only the input relations change.
  const use = (table: (typeof tables)[number], list: Row[]) => {
    args.push(JSON.stringify(list));
    return (
      "jsonb_populate_recordset(null::campus." +
      table +
      ",$" +
      args.length +
      "::jsonb)"
    );
  };
  const query = sql.replace(
    /campus\.(\w+)(?:\(\$(\d+)\))?/g,
    (original, name: string, param) => {
      if (
        (name === "vacancies" ||
          name === "production" ||
          name === "companies") &&
        changed[name]
      )
        return use(name, changed[name]!);
      if (name === "companies_at" && (data || changed.companies)) {
        const day = Number(values[Number(param) - 1]);
        const companies = (changed.companies ?? data!.companies).map((v) => {
          const company = { ...v };
          for (const r of results)
            if (
              r.language === "ru" &&
              r.company_id === company.id &&
              Number(r.day) <= day
            ) {
              for (const k of ["balance", "net_profit", "average_salary"])
                company[k] =
                  Number(company[k]) +
                  Number(k === "average_salary" ? r.pay_delta : r.profit_delta);
            }
          return company;
        });
        // Preserve the parameter and the composite row type.
        args.push(JSON.stringify(companies));
        return (
          "jsonb_populate_recordset(null::campus.companies,case when $" +
          param +
          "::int>0 then $" +
          args.length +
          "::jsonb end)"
        );
      }
      if (!data) return original;
      const table = tables.find((t) => t === name);
      if (!table) throw new MissingEdition();
      return use(table, data[table]);
    },
  );
  const tx = building.getStore();
  if (!tx) return (await client.query(query, args)).rows;
  // Several readers use Promise.all. A transaction's single pg client must run
  // their recordset queries in sequence, including during late enrolment.
  const result = tx.tail.then(() => tx.c.query(query, args));
  tx.tail = result;
  return (await result).rows;
}
