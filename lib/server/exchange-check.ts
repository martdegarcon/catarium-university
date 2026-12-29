import { storyJob } from "./story-links";
import { uuid } from "./world-id.mjs";
import {
  isPublication,
  names,
  columns,
  languages,
  numeric,
  type Scope,
  type Dataset,
  type Sheet,
  type Fields,
  type Report,
  type Catalogue,
} from "../course-exchange";
import { activeOps } from "../homework-builder";
import { fieldTypes, interval } from "./exchange-content";
import type { Entry, Issues } from "./exchange-files";

const temp = /^new-\d{3,}$/;
const token = /\{\{(role|fact):([\w.#-]+)\}\}/g;
const money = new Set([
  "volume",
  "funding",
  "average_salary",
  "authorized_capital",
  "net_profit",
  "balance",
]);
export type Change = { sheet: Sheet; fields: Fields };
const keyOf = (s: Sheet, id: string) => s + "/" + id;
export function overlay(base: Dataset, changes: Change[]) {
  const maps = new Map(
    names.map((s) => [s, new Map(base[s].map((r) => [r.id, r]))]),
  );
  for (const { sheet, fields } of changes) {
    const records = maps.get(sheet)!;
    // Keep columns introduced after a saved revision was published.
    const old = records.get(fields.id);
    const row = { ...old, ...fields };
    for (const col of columns(sheet)) row[col] ??= "";
    records.set(fields.id, row);
  }
  const rows = { ...base };
  for (const sheet of names) rows[sheet] = [...maps.get(sheet)!.values()];
  return rows;
}
function normalize(col: string, v: string) {
  if (!v || !numeric.has(col)) return v;
  if (!(money.has(col) ? /^-?\d+(?:[.,]\d{1,2})?$/ : /^-?\d+$/).test(v))
    return null;
  const parts = v.replace(",", ".").split(".");
  if (!Number.isSafeInteger(Number(parts[0] + (parts[1] ?? "").padEnd(2, "0"))))
    return null;
  return String(Number(v.replace(",", ".")));
}
const validDate = (s: string) =>
  /^\d{4}-(0[1-9]|1[0-2])-01$/.test(s) && Number.isFinite(Date.parse(s));
export function checkRows(
  base: Dataset,
  c: Catalogue,
  scope: Scope,
  entries: Entry[],
  issues: Issues,
  trustedNew: boolean | "catalog" = false,
) {
  const report: Report = {
    errors: issues.errors,
    diff: [],
    added: 0,
    updated: 0,
    unchanged: 0,
  };
  const changes: Change[] = [];
  const submitted = new Map<string, number>();
  const original = new Map(
    names.map((s) => [s, new Map(c.rows[s].map((r) => [r.id, r]))]),
  );
  for (const { sheet, row, fields: f } of entries) {
    const key = keyOf(sheet, f.id);
    if (submitted.has(key)) issues.add(sheet, row, "id", "DUPLICATE");
    submitted.set(key, row);
    const old = original.get(sheet)!.get(f.id);
    if (!old && !trustedNew && !temp.test(f.id))
      issues.add(sheet, row, "id", f.id ? "REF" : "REQUIRED");
    if (sheet === "References") issues.add(sheet, row, "id", "READ_ONLY");
    let changed = false;
    for (const col of columns(sheet)) {
      // The administrator may have stored a measured quantity at database precision.
      const value =
        col === "volume" && old?.volume === f.volume
          ? f.volume
          : normalize(col, f[col]);
      if (value === null) issues.add(sheet, row, col, "NUMBER");
      else f[col] = value;
      if (f[col] !== (old?.[col] ?? "")) {
        changed = true;
        report.diff.push({
          sheet,
          id: f.id,
          column: col,
          before: old?.[col] ?? "",
          after: f[col],
        });
      }
    }
    if (!changed) {
      report.unchanged++;
      continue;
    }
    if (old) report.updated++;
    else report.added++;
    changes.push({ sheet, fields: f });
    if (old && isPublication(sheet)) {
      for (const col of [
        "day",
        "kind",
        "object_type",
        "object_id",
        "author_role",
        "author_id",
      ])
        if (old[col] !== f[col]) issues.add(sheet, row, col, "READ_ONLY");
    }
    if (old && sheet === "Jobs" && storyJob(f.id)) {
      for (const col of ["company_id", "first_day", "last_day", "employment"]) {
        if (old[col] !== f[col]) issues.add(sheet, row, col, "READ_ONLY");
      }
    }
    if (sheet === "Companies") {
      if (!old) issues.add(sheet, row, "id", "READ_ONLY");
      else
        for (const l of languages)
          if (old["name_" + l] !== f["name_" + l])
            issues.add(sheet, row, "name_" + l, "READ_ONLY");
    }
    if (
      !old &&
      trustedNew !== "catalog" &&
      (sheet === "News" || sheet === "LaborNews")
    )
      issues.add(sheet, row, "day", "READ_ONLY");
    const [from, to] = interval(sheet, f, c.origin);
    if (from > scope.to_day || to < scope.from_day)
      issues.add(
        sheet,
        row,
        sheet === "Production"
          ? "period_start"
          : f.first_day
            ? "first_day"
            : "day",
        "RANGE",
      );
  }
  const rows = overlay(base, changes);
  const index = new Map(
    names.map((s) => [s, new Map(rows[s].map((r) => [r.id, r]))]),
  );
  const get = (s: Sheet, id: string) => index.get(s)?.get(id);
  const refs = index.get("References")!;
  const dependencies = new Map<string, string[]>();
  const changed = new Set(changes.map((x) => keyOf(x.sheet, x.fields.id)));
  // Recheck dependent rows too: an omitted row can still reference an edited task or job.
  for (const sheet of names) {
    if (sheet === "References") continue;
    for (const f of rows[sheet]) {
      const key = keyOf(sheet, f.id);
      const row = submitted.get(key) ?? 0;
      const error = (
        col: string,
        code: Parameters<Issues["add"]>[3] = "INVALID",
      ) => issues.add(sheet, row, col, code);
      const required = (...cols: string[]) => {
        for (const col of cols) if (!f[col]?.trim()) error(col, "REQUIRED");
      };
      const day = +(f.day || f.first_day || 1);
      const ref = (id: string, type: string, d = day) => {
        const r = refs.get(id);
        return r && r.type === type && +r.valid_from <= d && +r.valid_to >= d;
      };
      function i18n(...fields: string[]) {
        for (const prefix of fields)
          required(...languages.map((l) => prefix + "_" + l));
      }
      for (const col of ["day", "first_day", "last_day"]) {
        if (
          !Object.hasOwn(f, col) ||
          (col === "last_day" &&
            sheet === "Jobs" &&
            !f[col] &&
            f.employment === "regular")
        )
          continue;
        if (!f[col]) error(col, "REQUIRED");
        else if (
          !Number.isInteger(+f[col]) ||
          +f[col] < 1 ||
          +f[col] > 180 ||
          (col === "last_day" && +f[col] < +f.first_day)
        )
          error(col, "RANGE");
      }
      if (isPublication(sheet)) {
        i18n("body");
        if (sheet !== "Posts" || languages.some((l) => !!f["title_" + l]))
          i18n("title");
        if (
          sheet === "News"
            ? !["main", "background"].includes(f.kind)
            : sheet === "LaborNews"
              ? f.kind !== "labor"
              : !["post", "blog", "vk", "telegram"].includes(f.kind)
        )
          error("kind");
        if (Boolean(f.author_id) === Boolean(f.author_role))
          error("author_role");
        if (f.author_role && !ref(f.author_role, "role"))
          error("author_role", "REF");
        if (
          f.author_id &&
          !["politician", "company", "author"].some((t) => ref(f.author_id, t))
        )
          error("author_id", "REF");
        if (!f.object_id && !f.object_type) {
          if (
            f.kind !== "background" ||
            !(f.author_role === "editorial" || ref(f.author_id, "author"))
          )
            error("object_id", "REQUIRED");
        } else if (f.object_type === "job") {
          const job = get("Jobs", f.object_id);
          if (!job || day < +job.first_day || day > +(job.last_day || 180))
            error("object_id", "REF");
        } else if (
          !["company", "politician", "party", "university"].includes(
            f.object_type,
          ) ||
          !ref(f.object_id, f.object_type)
        )
          error("object_id", "REF");
        const ids = f.fact_ids
          ? f.fact_ids.split(",").map((i) => i.trim())
          : [];
        if (new Set(ids).size !== ids.length) error("fact_ids", "DUPLICATE");
        for (const id of ids) {
          const [jobId, field, ...extra] = id.split(".");
          const job = get("Jobs", jobId);
          if (
            job &&
            ["salary_min", "salary_max", "title", "closing"].includes(field) &&
            !extra.length
          ) {
            if (day < +job.first_day || day > +(job.last_day || 180))
              error("fact_ids", "REF");
          } else if (!ref(id, "fact")) error("fact_ids", "REF");
        }
        const titleTokens: string[] = [];
        const sets = languages.map((l) => {
          const keys = new Set<string>();
          for (const field of ["title_" + l, "body_" + l]) {
            const content = f[field];
            const rest = content.replace(
              token,
              (_, type: string, id: string) => {
                keys.add(type + ":" + id);
                if (type === "role" ? !ref(id, "role") : !ids.includes(id))
                  error(field, "REF");
                return "";
              },
            );
            if (/\{\{|\}\}/.test(rest)) error(field, "TOKENS");
            if (field.startsWith("title_"))
              titleTokens.push([...keys].sort().join(","));
          }
          return [...keys].sort().join(",");
        });
        for (const [i, l] of languages.entries())
          if (i && sets[i] !== sets[0])
            error(
              (titleTokens[i] !== titleTokens[0] ? "title_" : "body_") + l,
              "TOKENS",
            );
        if (
          changed.has(key) &&
          ["company-2", "mark-berezin-2"].includes(f.id)
        ) {
          const mandatory = f.id === "company-2" ? "closing" : "vacancy-count";
          if (!sets[0].split(",").includes("fact:" + mandatory))
            error("body_ru", "TOKENS");
        }
      }
      if (sheet === "Companies") {
        if (!ref(f.id, "company")) error("id", "REF");
        if (f.currency !== "KAT") error("currency");
        required(
          "employee_count",
          "average_salary",
          "authorized_capital",
          "net_profit",
          "balance",
        );
        for (const col of [
          "employee_count",
          "average_salary",
          "authorized_capital",
        ])
          if (+f[col] < 0) error(col, "RANGE");
        if (+f.employee_count > 2147483647) error("employee_count", "RANGE");
        if (+f.average_salary >= 1e10) error("average_salary", "RANGE");
        for (const col of ["authorized_capital", "net_profit", "balance"])
          if (Math.abs(+f[col]) >= 1e13) error(col, "RANGE");
      }
      if (sheet === "Jobs" || sheet === "Production") {
        if (
          !ref(
            f.company_id,
            "company",
            sheet === "Jobs"
              ? day
              : Math.max(1, interval(sheet, f, c.origin)[0]),
          )
        )
          error("company_id", "REF");
        if (f.currency !== "KAT") error("currency");
        if (sheet === "Jobs") {
          i18n("title");
          if (!["regular", "project"].includes(f.employment))
            error("employment");
          if (+f.salary_max >= 1e8) error("salary_max", "RANGE");
          if (!(+f.salary_min > 0)) error("salary_min", "RANGE");
          if (!(+f.salary_max >= +f.salary_min && +f.salary_max > 0))
            error("salary_max", "RANGE");
        } else {
          i18n("product");
          required("period_start");
          if (f.volume && !f.unit) error("unit", "REQUIRED");
          if (!f.volume && f.unit) error("volume", "REQUIRED");
          if (!validDate(f.period_start)) error("period_start", "DATE");
          if (+f.volume < 0) error("volume", "RANGE");
          if (+f.funding < 0) error("funding", "RANGE");
          if (f.unit && !ref(f.unit, "unit")) error("unit", "REF");
          if (f.partner_id) {
            if (f.partner_id === f.company_id || !ref(f.partner_id, "company"))
              error("partner_id", "REF");
            i18n("relation");
          } else if (languages.some((l) => f["relation_" + l]))
            error("partner_id", "REQUIRED");
        }
      }
      if (sheet === "Tasks") {
        i18n("title", "prompt");
        if (!["single_pdf", "fields"].includes(f.submission_mode))
          error("submission_mode");
      }
      if (sheet === "Metrics" || sheet === "Facts") {
        const t = get("Tasks", f.task_id);
        if (!t) error("task_id", "REF");
        else if (day < +t.first_day || day > +t.last_day) error("day", "RANGE");
        if (sheet === "Metrics") {
          required("unit");
          if (f.operation === "difference") {
            const parts = f.field.split(",").map((v) => v.trim());
            if (
              f.source !== "Metrics" ||
              f.group_by ||
              f.filter_id ||
              parts.length !== 2 ||
              parts[0] === parts[1]
            )
              error("field");
            for (const id of parts) {
              const other = get("Metrics", id);
              if (
                !other ||
                other.task_id !== f.task_id ||
                other.day !== f.day ||
                other.unit !== f.unit
              )
                error("field", "REF");
            }
            dependencies.set(f.id, parts);
          } else {
            if (!Object.hasOwn(activeOps, f.operation)) error("operation");
            const fields = Object.hasOwn(fieldTypes, f.source)
              ? fieldTypes[f.source]
              : undefined;
            if (!fields) error("source", "REF");
            const type =
              fields && Object.hasOwn(fields, f.field)
                ? fields[f.field]
                : undefined;
            if (
              ["count", "share"].includes(f.operation)
                ? !!f.field
                : !type ||
                  (type === "id" &&
                    ["avg", "sum", "rank"].includes(f.operation))
            )
              error("field");
            if (f.group_by && (!fields || !Object.hasOwn(fields, f.group_by)))
              error("group_by", "REF");
            if (
              f.filter_id &&
              (!ref(f.filter_id, "filter") ||
                !(f.filter_id === "domestic"
                  ? f.source === "education"
                  : ["production", "vacancies", "companies"].includes(
                      f.source,
                    )))
            )
              error("filter_id", "REF");
            if (["share", "rank"].includes(f.operation) && !f.filter_id)
              error("filter_id", "REQUIRED");
            const unit =
              f.operation === "share"
                ? "%"
                : f.operation === "rank"
                  ? "rank"
                  : f.operation === "leaders"
                    ? "id"
                    : type === "money" && ["sum", "avg"].includes(f.operation)
                      ? "KAT"
                      : "count";
            if (f.unit !== unit) error("unit");
          }
        } else {
          i18n("statement", "explanation");
          if (f.source_type === "Documents" || f.source_type === "References") {
            const r = refs.get(f.source_id);
            if (
              !r ||
              (f.source_type === "Documents" && r.type !== "document") ||
              !ref(f.source_id, r.type)
            )
              error("source_id", "REF");
          } else if (
            ["News", "Posts", "LaborNews", "Jobs", "Production"].includes(
              f.source_type,
            )
          ) {
            const source = get(f.source_type as Sheet, f.source_id);
            if (!source) error("source_id", "REF");
            else {
              const [first, last] = interval(
                f.source_type as Sheet,
                source,
                c.origin,
              );
              if (
                day < first ||
                (["Jobs", "Production"].includes(f.source_type) && day > last)
              )
                error("source_id", "REF");
            }
          } else error("source_type", "REF");
        }
      }
    }
  }
  const done = new Set<string>();
  for (const start of dependencies.keys()) {
    const stack = [{ id: start, close: false }],
      active = new Set<string>();
    while (stack.length) {
      const { id, close } = stack.pop()!;
      if (close) {
        active.delete(id);
        done.add(id);
        continue;
      }
      if (done.has(id)) continue;
      if (active.has(id)) {
        issues.add(
          "Metrics",
          submitted.get(keyOf("Metrics", id)) ?? 0,
          "field",
          "CYCLE",
        );
        continue;
      }
      active.add(id);
      stack.push({ id, close: true });
      for (const dep of dependencies.get(id) ?? [])
        stack.push({ id: dep, close: false });
    }
  }
  return { changes, report };
}

export function assignIds(changes: Change[], course: string, revision: string) {
  const idMap: NonNullable<Report["idMap"]> = {};
  for (const { sheet, fields } of changes)
    if (temp.test(fields.id))
      (idMap[sheet] ??= {})[fields.id] = uuid(
        ["course-import", course, revision, sheet, fields.id].join("/"),
      );
  const replace = (s: string, id: string) => idMap[s]?.[id] ?? id;
  const resolved = changes.map(({ sheet, fields }) => {
    const f = { ...fields, id: replace(sheet, fields.id) } as Fields;
    if (f.task_id) f.task_id = replace("Tasks", f.task_id);
    if (f.source_type && f.source_id)
      f.source_id = replace(f.source_type, f.source_id);
    if (f.operation === "difference")
      f.field = f.field
        .split(",")
        .map((id) => replace("Metrics", id.trim()))
        .join(",");
    if (f.object_type === "job") f.object_id = replace("Jobs", f.object_id);
    if (f.fact_ids) {
      const swap = (v: string) =>
        v.replace(/^new-\d{3,}(?=\.)/, (m) => replace("Jobs", m));
      f.fact_ids = f.fact_ids
        .split(",")
        .map((v) => swap(v.trim()))
        .join(",");
      for (const l of languages)
        for (const col of ["title_" + l, "body_" + l])
          f[col] = f[col].replace(token, (match, type, id) =>
            type === "fact" ? "{{fact:" + swap(id) + "}}" : match,
          );
    }
    return { sheet, fields: f };
  });
  return { idMap, resolved };
}
