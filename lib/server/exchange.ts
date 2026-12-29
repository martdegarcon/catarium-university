import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";
import { checksum } from "./release-data";
import { releaseTransaction } from "./homework-release";
import { group, MaterialError } from "./course-revision";
import { today, groupDay, groupOrigin } from "./study";
import { baseline, filterPeriod, variables } from "./exchange-content";
import { overlay, assignIds, checkRows, type Change } from "./exchange-check";
import { decode, Issues, type Entry } from "./exchange-files";
import {
  isPublication,
  materialSheets,
  columns,
  sections,
  sheets,
  type Lang,
  type Scope,
  type Catalogue,
  type Fields,
  type Dataset,
  type Report,
} from "../course-exchange";

const day = z.coerce.number().int().min(1).max(180);
export const scopeSchema = z
  .object({
    group: z.uuid(),
    section: z.enum(sections),
    from_day: day,
    to_day: day,
  })
  .refine((o) => o.to_day >= o.from_day, { path: ["to_day"] });
export const metaSchema = z.object({
  action: z.enum(["check", "confirm", "validate"]),
  requestId: z.uuid(),
  revision: z.string().min(1).max(150),
  digest: z.string().length(64).optional(),
  groups: z.array(z.uuid()).max(1000).default([]),
  effectiveDay: day.optional(),
});
type Meta = z.infer<typeof metaSchema>;
type Upload =
  | { format: "xlsx" | "csv"; bytes: ArrayBuffer }
  | { format: "form"; fields: Fields };
function conflict(field = "base_revision"): never {
  throw new MaterialError(409, field, "CONFLICT");
}
export async function context(c: PoolClient, actor: string, s: Scope) {
  const state = await group(c, actor, s.group, false);
  const { parent, g, draft } = state;
  const history = (
    await c.query<{ id: string; changes: Change[]; revision: number }>(
      "select id,changes,revision from course_import where owner_id=$1 and course_id=$2 order by revision",
      [actor, s.group],
    )
  ).rows;
  const head = history.at(-1);
  const source = await baseline(c, state);
  const delivery = state.base.deliveries?.[0];
  const rows = overlay(source, [
    ...(delivery?.changes ?? []),
    ...history.flatMap((r) =>
      r.changes.filter(
        (ch) =>
          r.revision > (delivery?.importRevision ?? 0) ||
          ["Tasks", "Metrics", "Facts"].includes(ch.sheet),
      ),
    ),
  ]);

  // Public variable IDs only. Private Facts never enter the material reference list.
  for (const j of rows.Jobs)
    for (const field of ["salary_min", "salary_max"]) {
      const min = field === "salary_min";
      rows.References.push({
        id: j.id + "." + field,
        type: "fact",
        label_ru: j.title_ru + (min ? " · от" : " · до"),
        label_en: j.title_en + (min ? " · min" : " · max"),
        label_zh: j.title_zh + (min ? " · 下限" : " · 上限"),
        valid_from: j.first_day,
        valid_to: j.last_day || "180",
      });
    }
  const groups = (
    await c.query(
      `select g.id,g.name,greatest(` +
        groupDay +
        `,coalesce((select max(effective_day) from course_binding b where b.group_id=g.id),0))+1 as next,least(180,t.ends-` +
        groupOrigin +
        `+1) as last from study_groups g join study_terms t on t.id=g.term where g.teacher_id=$1 and t.ends>=` +
        today +
        ` order by g.id`,
      [actor],
    )
  ).rows;
  const adminRevision = (
    await c.query("select to_regclass('campus.catalog_log') installed")
  ).rows[0].installed
    ? (
        await c.query(
          "select id from campus.catalog_log where scope not like 'Old%' order by at desc,id desc limit 1",
        )
      ).rows[0]?.id
    : undefined;
  const revision = [
    parent.id,
    draft?.revision ?? 0,
    head?.id ?? 0,
    ...(adminRevision ? [adminRevision] : []),
  ].join("/");
  const catalogue: Catalogue = {
    revision,
    rows: filterPeriod(rows, s, g.origin),
    origin: g.origin,
    groups,
  };
  return { rows, state, head, catalogue };
}
export function catalogue(actor: string, s: Scope) {
  return releaseTransaction(async (c) => {
    await c.query("set transaction isolation level repeatable read, read only");
    const data = await context(c, actor, s);
    const imports = (
      await c.query(
        "select id,revision,section from course_import where course_id=$1 and owner_id=$2 and section=any($3) order by revision desc",
        [s.group, actor, ["materials", ...materialSheets]],
      )
    ).rows;
    // Only the selected sheets and public lookup values travel in this response.
    const rows = { ...data.catalogue.rows };
    for (const k of Object.keys(rows) as (keyof Dataset)[])
      if (k !== "References" && !sheets(s.section).includes(k)) rows[k] = [];
    return { ...data.catalogue, rows, imports, history: data.state.history };
  });
}
function formEntry(upload: Fields, s: Scope, issues: Issues): Entry[] {
  const list = sheets(s.section);
  if (list.length !== 1 || list[0] === "References")
    throw new MaterialError(400, "section", "INVALID");
  const sheet = list[0],
    expected = columns(sheet);
  for (const k of Object.keys(upload))
    if (!expected.includes(k)) issues.add(sheet, 1, k, "HEADER");
  for (const k of expected)
    if (!Object.hasOwn(upload, k)) issues.add(sheet, 1, k, "HEADER");
  return issues.errors.length ? [] : [{ sheet, row: 2, fields: { ...upload } }];
}
export async function exchange(
  actor: string,
  s: Scope,
  meta: Meta,
  upload: Upload,
  lang: Lang,
) {
  const confirm = meta.action === "confirm";
  const command = checksum([
    s,
    meta,
    upload.format,
    upload.format === "form" ? upload.fields : checksumBytes(upload.bytes),
  ]);
  // Decode an untrusted archive outside the write transaction.
  const initial = await catalogue(actor, s);
  const issues = new Issues(lang);
  const entries =
    upload.format === "form"
      ? formEntry(upload.fields, s, issues)
      : await decode(upload.bytes, upload.format, initial, s, issues);
  return releaseTransaction(async (c) => {
    if (confirm) {
      const ids = [...new Set([s.group, ...meta.groups])].sort();
      const owned = (
        await c.query(
          "select g.id from study_groups g join users u on u.id=g.teacher_id where g.teacher_id=$1 and u.role='teacher' and not u.blocked and g.id=any($2) order by g.id for update of g",
          [actor, ids],
        )
      ).rows;
      if (ids.length !== owned.length)
        throw new MaterialError(404, "groups", "NOT_FOUND");
      await c.query("select pg_advisory_xact_lock(hashtext($1))", [
        actor + meta.requestId,
      ]);
      const prior = (
        await c.query(
          "select id,command_hash,id_map from course_import where owner_id=$1 and request_id=$2",
          [actor, meta.requestId],
        )
      ).rows[0];
      if (prior) {
        if (prior.command_hash !== command) conflict("requestId");
        return {
          status: 200,
          data: { version: prior.id, idMap: prior.id_map },
        };
      }
    } else if (meta.action === "check")
      await c.query(
        "set transaction isolation level repeatable read, read only",
      );
    const { catalogue: cat, rows, state, head } = await context(c, actor, s);
    if (
      cat.revision !== meta.revision ||
      issues.errors.some((e) => e.code === "CONFLICT")
    )
      conflict();
    const result = checkRows(
      rows,
      cat,
      s,
      structuredClone(entries),
      newIssues(issues),
    );
    const { report, changes } = result;
    if (report.errors.length) return { status: 422, data: report };
    // decode verifies the complete, read-only sheet and excludes it from edits.
    // Count matches only when the user checked the reference file itself.
    if (s.section === "References")
      report.unchanged = cat.rows.References.length;
    // An offer's stable ID affects the student's salary. Use the same IDs for preview and storage.
    const { idMap, resolved } = assignIds(changes, s.group, cat.revision);
    if (changes.some((r) => isPublication(r.sheet))) {
      const { variant, value } = await variables(
        c,
        state,
        overlay(rows, resolved),
      );
      const samples: Report["samples"] = [];
      for (const [i, change] of resolved.entries()) {
        if (!isPublication(change.sheet)) continue;
        const f = change.fields;
        for (const field of ["title_" + lang, "body_" + lang]) {
          if (!f[field]?.includes("{{")) continue;
          const text = f[field].replace(
            /\{\{(role|fact):([\w.#-]+)\}\}/g,
            (_, type, id) => value(type, id, +f.day, lang) ?? "",
          );
          samples.push({ id: changes[i].fields.id, variant, field, text });
        }
      }
      report.samples = samples;
    }
    report.digest = checksum([s, cat.revision, commandSource(upload), changes]);
    if (meta.action === "validate") {
      if (!meta.effectiveDay || !meta.groups.length || !changes.length)
        throw new MaterialError(422, "groups", "INVALID");
      const { stage } = await import("./publication");
      return stage(
        c,
        actor,
        {
          source: s.group,
          groups: meta.groups,
          effectiveDay: meta.effectiveDay,
          baseRevision: meta.revision,
          changes: resolved,
          idMap,
          requestId: meta.requestId,
          command,
          unchanged: report.unchanged,
        },
        lang,
      );
    }
    if (!confirm || !changes.length) return { status: 200, data: report };
    if (!meta.digest || meta.digest !== report.digest) conflict("digest");
    const effective = meta.effectiveDay;
    if (
      !effective ||
      !meta.groups.length ||
      meta.groups.length !== new Set(meta.groups).size ||
      state.g.closed
    )
      throw new MaterialError(422, "groups", "INVALID");
    for (const id of meta.groups) {
      const g = cat.groups.find((v) => v.id === id);
      if (!g || effective < g.next || effective > g.last)
        conflict("effectiveDay");
    }
    const saved = (
      await c.query(
        `insert into course_import(owner_id,course_id,parent_id,base_revision,revision,section,changes,target_groups,effective_day,request_id,command_hash,id_map)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,
        [
          actor,
          s.group,
          head?.id ?? null,
          state.parent.id,
          (head?.revision ?? 0) + 1,
          s.section,
          JSON.stringify(resolved),
          meta.groups,
          effective,
          meta.requestId,
          command,
          JSON.stringify(idMap),
        ],
      )
    ).rows[0];
    return { status: 201, data: { version: saved.id, idMap } };
  });
}
function newIssues(original: Issues) {
  const copy = new Issues(original.lang);
  copy.errors.push(...original.errors);
  return copy;
}
function checksumBytes(bytes: ArrayBuffer) {
  return createHash("sha256").update(new Uint8Array(bytes)).digest("hex");
}
function commandSource(upload: Upload) {
  return upload.format === "form" ? upload.fields : checksumBytes(upload.bytes);
}
