import { isPublication, type Fields, type Lang } from "../course-exchange";
import type { Change } from "./exchange-check";
import type { Pilot } from "./course-data";
import { applyText, languages } from "./course-data";
import type { Country } from "./politics-snapshot";
import type { Publication } from "./proceedings";
import { speakers } from "./profile-links";
import { leaderProfiles, leaderPath } from "../opinion-leaders";
import { courseDate, calendarLabel } from "../course-calendar";
import { quoteV1, aventaId } from "./aventa";
import { marketAt } from "./market";
import { crisisPay, crisisAt, availableInCrisis, type Crisis } from "./crisis";
import type { Draft } from "./social-pilot";

export type Delivery = {
  day: number;
  origin: string;
  importRevision: number;
  changes: Change[];
  jobs: Fields[];
  refs: Fields[];
  responses: Publication[];
  periods: Crisis[];
};
export const latest = (p: Pilot, day = 180) =>
  p.deliveries?.find((v) => v.day <= day);
export function offer(
  f: Fields,
  d: number,
  variant: number,
  periods: Crisis[],
) {
  const raw = {
    id: f.id,
    company_id: f.company_id,
    opens: +f.first_day,
    closes: +(f.last_day || 180),
    employment_type: f.employment === "project" ? "contract" : "full-time",
    salary_min: +f.salary_min,
    salary_max: +f.salary_max,
  };
  if (d < raw.opens || d > raw.closes) return;
  const effective = marketAt(d, variant, [])(raw);
  if (!crisisAt(periods, d)) return effective;
  if (availableInCrisis(raw)) return crisisPay(effective);
}
type RecordRow = Record<string, unknown>;
// Apply a dated edition before filtering and individualising a market query.
export function materialRows(
  raw: RecordRow[],
  v: Delivery,
  table: "vacancies" | "production" | "companies",
  lang = "ru",
) {
  const map = new Map(raw.map((r) => [r.id, r]));
  for (const { sheet, fields: f } of v.changes) {
    if (table === "companies" && sheet === "Companies") {
      const company = map.get(f.id);
      if (company)
        map.set(f.id, {
          ...company,
          employee_count: +f.employee_count,
          average_salary: +f.average_salary,
          authorized_capital: +f.authorized_capital,
          net_profit: +f.net_profit,
          balance: +f.balance,
        });
    }
    if (table === "vacancies" && sheet === "Jobs") {
      const old = map.get(f.id);
      const mode =
        f.employment === "project"
          ? "contract"
          : old?.employment_type && old.employment_type !== "contract"
            ? old.employment_type
            : "full-time";
      const date = courseDate(v.origin, +f.first_day) + "T09:00:00Z";
      map.set(f.id, {
        description: "",
        location: "",
        requirements: [],
        created_at: date,
        updated_at: date,
        ...old,
        ...Object.fromEntries(
          languages.flatMap((l) => {
            const requirements = f["requirements_" + l];
            const fields: [string, unknown][] = [];
            for (const name of ["description", "location"]) {
              const val = f[name + "_" + l];
              if (val === undefined) continue;
              fields.push([name + "_" + l, val]);
              if (l === "ru") fields.push([name, val]);
            }
            if (requirements !== undefined)
              fields.push([
                l === "ru" ? "requirements" : "requirements_" + l,
                requirements ? requirements.split(/\r?\n/) : [],
              ]);
            return fields;
          }),
        ),
        id: f.id,
        company_id: f.company_id,
        title: f.title_ru,
        title_ru: f.title_ru,
        title_en: f.title_en,
        title_zh: f.title_zh,
        employment_type: mode,
        opens: +f.first_day,
        closes: +(f.last_day || 180),
        salary_min: +f.salary_min,
        salary_max: +f.salary_max,
      });
    }
    if (table === "production" && sheet === "Production") {
      const d = Math.max(
        1,
        (Date.parse(f.period_start) - Date.parse(v.origin)) / 86400000 + 1,
      );
      map.set(f.id, {
        ...map.get(f.id),
        resource: (f.resource ?? map.get(f.id)?.resource) || null,
        id: f.id,
        company_id: f.company_id,
        day: map.get(f.id)?.day ?? d,
        product: f["product_" + lang],
        quantity: f.volume ? +f.volume : null,
        funding: f.funding || null,
        unit: f.unit || null,
        partner_id: f.partner_id || null,
        relation: f["relation_" + lang] || null,
      });
    }
  }
  return [...map.values()];
}

export type Reader = { variant: number; countryAt: (d: number) => Country };
export function editionSpeakers(reader: Reader, responses: Publication[]) {
  const cache = new Map<number, Publication["speaker"]>();
  return (role: string) => {
    const d = Number(role.slice("speaker-".length));
    if (!cache.has(d)) {
      const rows = responses.filter((r) => r.day <= d);
      const person = speakers(reader.countryAt(d), rows, reader.variant).find(
        (r) => r.day === d,
      )?.speaker;
      cache.set(d, person);
    }
    return cache.get(d);
  };
}
export function renderEdition(
  p: Pilot,
  v: Delivery,
  reader: Reader,
  until: number,
) {
  const { variant, countryAt } = reader;
  const speaker = editionSpeakers(
    reader,
    v.responses.filter((r) => r.day <= until),
  );
  const leaders = leaderProfiles(p.editorial);
  const refs = new Map(v.refs.map((r) => [r.id, r]));
  const jobs = new Map(v.jobs.map((j) => [j.id, j]));
  const crew = v.jobs.filter(
    (j) => j.company_id === aventaId && offer(j, 2, variant, v.periods),
  );
  const latestJobs = crew
    .filter((j) => j.first_day === "2")
    .sort((a, b) => a.id.localeCompare(b.id));
  function value(type: string, id: string, day: number, l: Lang) {
    if (type === "role") {
      if (id.startsWith("speaker-")) return speaker(id)?.name;
      if (id === "reporter") return p.News["1"][l].author;
      return refs.get(id)?.["label_" + l];
    }
    if (id === "date") return calendarLabel(courseDate(v.origin, day), l);
    if (id === "closing") {
      const j = latestJobs[variant % latestJobs.length];
      return j
        ? calendarLabel(courseDate(v.origin, +j.last_day), l)
        : undefined;
    }
    if (id === "vacancy-count") return String(crew.length);
    if (id === "vessel") return String(quoteV1(variant, p.Facts.quote).vessel);
    const [key, field] = id.split(".");
    const job = jobs.get(key);
    if (job && field === "title") return job["title_" + l];
    if (job && field === "closing")
      return calendarLabel(courseDate(v.origin, +(job.last_day || 180)), l);
    if (job && (field === "salary_min" || field === "salary_max"))
      return offer(job, day, variant, v.periods)?.[field];
  }
  return v.changes
    .filter((c) => isPublication(c.sheet) && +c.fields.day <= until)
    .map(({ sheet, fields }) => {
      const f = { ...fields };
      const role = f.author_role;
      if (
        f.object_type === "politician" &&
        !countryAt(+f.day).people.some((x) => x.uuid === f.object_id)
      )
        throw Error("Missing politician");
      const person = role.startsWith("speaker-")
        ? speaker(role)
        : f.author_id && refs.get(f.author_id)?.type === "politician"
          ? countryAt(+f.day).people.find((x) => x.uuid === f.author_id)
          : null;
      if (
        (role.startsWith("speaker-") ||
          refs.get(f.author_id)?.type === "politician") &&
        !person
      )
        throw Error("Missing author");
      if (person) f.person = person.uuid;
      const leader = leaders.find((a) => a.id === role);
      if (leader) f.leader = leader.id;
      const company =
        role === "company"
          ? f.object_type === "job"
            ? jobs.get(f.object_id)?.company_id
            : f.object_type === "company"
              ? f.object_id
              : aventaId
          : refs.get(f.author_id)?.type === "company"
            ? f.author_id
            : null;
      if (company) f.company = company;
      for (const l of languages) {
        const by =
          (role === "reporter" ? p.News["1"][l].author : undefined) ??
          person?.name ??
          p.editorial?.Leaders?.[role]?.["name_" + l] ??
          leader?.name[l] ??
          refs.get(company || f.author_id || role)?.["label_" + l];
        if (!by) throw Error("Missing role");
        f["by_" + l] = by;
        for (const col of ["title_" + l, "body_" + l])
          f[col] = f[col].replace(
            /\{\{(role|fact):([\w.#-]+)\}\}/g,
            (_, kind, key) => {
              const x = value(kind, key, +f.day, l);
              if (x === undefined) throw Error("Missing variable");
              return String(x);
            },
          );
      }
      return { sheet, fields: f };
    });
}
export function personalCourse(p: Pilot, reader: Reader, day: number): Pilot {
  if (!p.deliveries?.length) return p;
  const result = structuredClone(p);
  const rendered: Change[] = [];
  // A post keeps the terms on its publication day, even after another salary change.
  for (const [i, v] of p.deliveries.entries()) {
    const last = Math.min(day, (p.deliveries[i - 1]?.day ?? 181) - 1);
    if (v.day > last) continue;
    const effective = v.changes.filter((r) => +r.fields.day >= v.day);
    rendered.push(
      ...renderEdition(p, { ...v, changes: effective }, reader, last),
    );
  }
  result.rendered = rendered;
  applyText(result, rendered);
  return result;
}
export function marketBulletin(course: Pilot, day: number, lang: string) {
  const f = course.rendered?.find(
    (c) => c.sheet === "LaborNews" && c.fields.id === String(day),
  )?.fields;
  return f
    ? { title: f["title_" + lang], content: f["body_" + lang] }
    : undefined;
}
export function applyPosts(posts: Draft[], p: Pilot, l: Lang, day: number) {
  for (const { sheet, fields: f } of p.rendered ?? []) {
    if (sheet !== "Posts" || +f.day > day) continue;
    const [id, choice] = f.id.split("#"),
      title = f["title_" + l],
      body = f["body_" + l];
    const entry = posts.find((r) => r.id === id);
    if (entry) {
      if (
        entry.jobId && f.object_type === "job"
          ? f.object_id !== entry.jobId
          : (entry.postIndex ?? 0) !== Number(choice ?? 1) - 1
      )
        continue;
      entry.body = title ? title + "\n\n" + body : body;
      continue;
    }
    // Existing alternatives are applied only to the matching visible post.
    if (p.Posts[id] || !/^[0-9a-f-]{36}$/.test(id)) continue;
    const profile = f.company
      ? "/" + l + "/labor-market/companies/" + f.company
      : f.person
        ? "/" + l + "/politics/persons/" + f.person
        : f.leader
          ? leaderPath(l, f.leader as Parameters<typeof leaderPath>[1])
          : undefined;
    posts.push({
      id,
      day: +f.day,
      clock: "12:00",
      by: f["by_" + l],
      profile,
      kind:
        f.kind === "vk"
          ? "VK"
          : f.kind === "telegram"
            ? "Telegram"
            : ["Блог", "Blog", "博客"][languages.indexOf(l)],
      body: title ? title + "\n\n" + body : body,
    });
  }
  return posts.sort(
    (a, b) => b.day - a.day || (b.clock ?? "").localeCompare(a.clock ?? ""),
  );
}
