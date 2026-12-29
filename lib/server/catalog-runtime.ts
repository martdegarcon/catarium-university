import type { Pool, PoolClient } from "pg";
import type { Fields } from "../course-exchange";
import type { Pilot } from "./course-data";
import type { Delivery } from "./course-delivery";

export type Editorial = Record<string, Record<string, Fields>>;
export type Settings = { editorial?: Editorial; delivery?: Delivery };
export async function readSettings(c: Pool | PoolClient): Promise<Settings> {
  // Rehearsals and historic database backups can predate the editorial catalogue.
  const {
    rows: [{ installed }],
  } = await c.query(
    "select to_regclass('campus.catalog_config') is not null installed",
  );
  if (!installed) return {};
  const { rows } = await c.query("select name,body from campus.catalog_config");
  return Object.fromEntries(rows.map((r) => [r.name, r.body]));
}
export const countryImages: Record<string, string> = {
  hero: "/catarium/img/Katarium_start.png",
  waterfall: "/catarium/img/Waterfall.png",
  tinaWilson: "/portraits/f-10.jpg",
  kimEvans: "/portraits/m-11.jpg",
};
export const socialPictures: Record<string, string> = {
  "company-1": "rig",
  "company-2": "engineers",
  "mark-berezin-5": "port",
  "company-5": "dispatcher",
  "company-9": "bay",
  "company-10": "mussels",
};
export function socialPhoto(
  ed: Editorial | undefined,
  p: { id: string; jobId?: string; postIndex?: number },
) {
  const index = p.postIndex ?? 0;
  const id = p.id + (index > 0 ? "#" + (index + 1) : "");
  const target = ed?.Posts?.[p.jobId ? "job/" + p.jobId : id];
  return (
    target?.image ??
    (socialPictures[p.id] ? "/social/" + socialPictures[p.id] + ".webp" : "")
  );
}
export function assignField(
  target: object,
  path: string,
  value: string | number,
) {
  const keys = path.split(".");
  let row = target as Record<string, unknown>;
  for (const key of keys.slice(0, -1))
    row = row[key] as Record<string, unknown>;
  row[keys.at(-1)!] = value;
}
export function editorialPilot(p: Pilot, ed: Editorial) {
  for (const [key, row] of Object.entries(ed.Documents ?? {}))
    for (const lang of ["ru", "en", "zh"] as const)
      if (row[lang] !== undefined) {
        const [id, ...path] = key.split(".");
        assignField(
          p.Documents[id as keyof typeof p.Documents][lang],
          path.join("."),
          row[lang],
        );
      }
  for (const [key, row] of Object.entries(ed.DocumentValues ?? {}))
    assignField(
      p.Documents,
      key,
      key.startsWith("H-01.") ? +row.value : row.value,
    );
  for (const [key, row] of Object.entries(ed.Rates ?? {}))
    assignField(p.Facts.quote, key, +row.amount);
  p.editorial = ed;
}
// Per-group publications win for matching rows. Freeze the catalogue together
// with the other sources whenever a new assignment is released.
export async function applyCatalog(
  c: Pool | PoolClient,
  group: string | null,
  p: Pilot,
  local: string[],
) {
  const settings = await readSettings(c);
  if (settings.editorial) editorialPilot(p, settings.editorial);
  const d = settings.delivery;
  if (!d) return;
  if (group) {
    const politicians = new Set(
      d.refs.filter((r) => r.type === "politician").map((r) => r.id),
    );
    const needsRoster = d.changes.some(
      ({ fields: f }) =>
        f.object_type === "politician" || politicians.has(f.author_id),
    );
    const {
      rows: [g],
    } = await c.query(
      "select greatest(t.starts,(g.created_at at time zone 'Europe/Moscow')::date)::text origin,case when $2 then array(select x->>'uuid' from jsonb_array_elements(t.snapshot->'people') x) end as roster from study_groups g join study_terms t on t.id=g.term where g.id=$1",
      [group, needsRoster],
    );
    if (g) {
      d.origin = g.origin;
      // A newly introduced politician may not exist in a pinned term.
      const roster = new Set<string>(g.roster);
      if (needsRoster)
        d.changes = d.changes.filter(
          ({ fields: f }) =>
            (f.object_type !== "politician" || roster.has(f.object_id)) &&
            (!politicians.has(f.author_id) || roster.has(f.author_id)),
        );
    }
  }
  d.changes = d.changes.filter(
    (ch) => !local.includes(ch.sheet + "/" + ch.fields.id.split("#")[0]),
  );
  if (!d.changes.length) return;
  const key = (v: Delivery["changes"][number]) => v.sheet + "/" + v.fields.id;
  for (const newer of p.deliveries ?? []) {
    const seen = new Set(newer.changes.map(key));
    const refs = new Set(newer.refs.map((r) => r.id));
    const jobs = new Set(newer.jobs.map((r) => r.id));
    newer.refs.push(...d.refs.filter((r) => !refs.has(r.id)));
    newer.jobs.push(...d.jobs.filter((r) => !jobs.has(r.id)));
    newer.changes.push(...d.changes.filter((v) => !seen.has(key(v))));
  }
  (p.deliveries ??= []).push(d);
}

// Supplemental rows have their own keys, never paths into a built-in document.
export function extras(ed: Editorial | undefined, section: string): Fields[] {
  return Object.values(ed?.["extra/" + section] ?? {}).sort(
    (a, b) =>
      Number(a.sequence) - Number(b.sequence) ||
      a.record_id.localeCompare(b.record_id),
  );
}
export function profileCover(ed: Editorial | undefined, profile: string) {
  return extras(ed, "Covers").find((r) => r.profile_id === profile)?.image;
}
