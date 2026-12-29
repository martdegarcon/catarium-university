import { z } from "zod";
import type { PoolClient } from "pg";
import {
  isMaterial,
  materialSheets,
  type Lang,
  type Report,
} from "../course-exchange";
import { checksum } from "./release-data";
import { courseAt } from "./course-data";
import { MaterialError, group } from "./course-revision";
import { releaseTransaction } from "./homework-release";
import { context } from "./exchange";
import { baseline, interval } from "./exchange-content";
import { checkRows, overlay, type Change } from "./exchange-check";
import { Issues } from "./exchange-files";
import { renderEdition, offer, type Delivery } from "./course-delivery";
import { semesterVariant } from "./semester-variant";
import { crises } from "./crisis";
import type { Publication } from "./proceedings";

const ids = z
  .array(z.uuid())
  .min(1)
  .max(1000)
  .refine((v) => new Set(v).size === v.length);
const targets = z.object({
  source: z.uuid(),
  groups: ids,
  effectiveDay: z.int().min(1).max(180),
  requestId: z.uuid(),
  baseRevision: z.string().min(1).max(150),
});
export const actionSchema = z.discriminatedUnion("action", [
  targets
    .extend({
      action: z.literal("validate"),
      version: z.uuid().optional(),
      restore: z.uuid().optional(),
    })
    .strict(),
  targets
    .extend({
      action: z.literal("publish"),
      batchId: z.uuid(),
      digest: z.string().length(64),
    })
    .strict(),
  z.strictObject({
    action: z.literal("cancel"),
    batchId: z.uuid(),
    source: z.uuid(),
    requestId: z.uuid(),
  }),
]);
type Stage = z.infer<typeof targets> & {
  command: string;
  changes: Change[];
  idMap?: Report["idMap"];
  unchanged: number;
  restore?: string;
  importRevision?: number;
};
type ConflictRow = { sheet: string; id: string; group: string };
export class Stale extends MaterialError {
  constructor(
    public changedRows: ConflictRow[] = [],
    field = "revision",
  ) {
    super(409, field, "CONFLICT");
  }
}
function missing(): never {
  throw new MaterialError(404, "batchId", "NOT_FOUND");
}
const full = (id: string) => ({
  group: id,
  from_day: 1,
  to_day: 180,
  section: "materials" as const,
});
const key = (c: Change) => c.sheet + "/" + c.fields.id;
const fail = (path: string): never => {
  throw new MaterialError(422, path, "INVALID");
};
async function lock(c: PoolClient, user: string, groups: string[]) {
  const ids = [...new Set(groups)].sort();
  const owned = await c.query(
    "select g.id from study_groups g join users u on u.id=g.teacher_id where g.teacher_id=$1 and u.role='teacher' and not u.blocked and g.id=any($2) order by g.id for update of g",
    [user, ids],
  );
  if (owned.rows.length !== ids.length) missing();
}
async function plan(c: PoolClient, user: string, cmd: Stage, lang: Lang) {
  const { source, groups, effectiveDay: d } = cmd;
  const current = await context(c, user, full(source));
  const targets = [];
  const previews: {
    group: string;
    variant: number;
    items: { sheet: string; id: string; day: number; text: string }[];
  }[] = [];
  const affected = new Set<number>();
  const works: { group: string; id: string }[] = [];
  for (const id of [...groups].sort()) {
    const state =
      id === source ? current.state : await group(c, user, id, false);
    const { g, parent, history, base, next, draft } = state;
    if (g.closed || d < next || d > g.last || draft)
      throw new Stale([], draft ? "draft" : "effectiveDay");
    const raw = await baseline(c, state);
    const old = base.deliveries?.[0]?.changes ?? [];
    const prior = overlay(raw, old);
    const versions = new Map(old.map((r) => [key(r), r]));
    let delta = cmd.changes;
    if (cmd.restore) {
      if (source !== id || !history.some((h) => h.id === cmd.restore))
        missing();
      const previous = await courseAt(c, id, g.day, cmd.restore);
      const older = previous.deliveries?.[0]?.changes ?? [];
      const restored = overlay(
        await baseline(c, { ...state, material: previous }),
        older,
      );
      const future = (r: Change) =>
        interval(r.sheet, r.fields, g.origin)[1] >= d;
      const records = new Map(older.filter(future).map((ch) => [key(ch), ch]));
      delta = [];
      for (const sheet of materialSheets) {
        const before = new Map(prior[sheet].map((r) => [r.id, r]));
        for (const fields of restored[sheet]) {
          const r = { sheet, fields };
          if (
            future(r) &&
            checksum(before.get(fields.id) ?? null) !== checksum(fields)
          )
            delta.push(r);
          before.delete(fields.id);
        }
        for (const fields of before.values())
          if (future({ sheet, fields })) {
            versions.delete(key({ sheet, fields }));
            affected.add(d);
          }
      }
      for (const r of old)
        if (future(r) && !records.has(key(r))) versions.delete(key(r));
    }
    const allowed = delta.filter((ch) => isMaterial(ch.sheet));
    if (delta.length !== allowed.length) fail("section");
    for (const ch of allowed) {
      const [first, last] = interval(ch.sheet, ch.fields, g.origin);
      if (last < d || first > 180 || first > g.last)
        fail(ch.sheet + "." + ch.fields.id + ".day");
      if (ch.sheet === "Jobs") {
        const job = prior.Jobs.find((j) => j.id === ch.fields.id);
        if (
          job &&
          +job.first_day < d &&
          (job.first_day !== ch.fields.first_day ||
            job.company_id !== ch.fields.company_id ||
            +(job.last_day || 180) < d)
        )
          fail("Jobs." + ch.fields.id + ".first_day");
        if (!job && first < d) fail("Jobs.first_day");
      }
      if (ch.sheet === "Production") {
        const p = prior.Production.find((r) => r.id === ch.fields.id);
        if (p && p.period_start !== ch.fields.period_start)
          fail("Production.period_start");
      }
      for (let n = Math.max(d, first); n <= Math.min(180, g.last, last); n++)
        affected.add(n);
      versions.set(key(ch), ch);
    }
    const changes = [...versions.values()];
    const result = overlay(raw, changes);
    const issues = new Issues(lang);
    // A previously unseen permanent ID has already been allocated by the owner's import.
    checkRows(
      result,
      { ...current.catalogue, origin: g.origin, rows: result },
      full(id),
      changes.map((r, i) => ({ ...r, fields: { ...r.fields }, row: i + 2 })),
      issues,
      true,
    );
    if (issues.errors.length)
      fail(issues.errors[0].sheet + "." + issues.errors[0].column);
    const roster = (
      await c.query(
        "select id,variant_no,signature,changes from study_assignments where group_id=$1 order by variant_no,id",
        [id],
      )
    ).rows;
    const jobs = result.Jobs;
    const document: Delivery = {
      day: d,
      origin: g.origin,
      changes,
      jobs,
      importRevision:
        id === source
          ? (cmd.importRevision ?? current.head?.revision ?? 0)
          : (base.deliveries?.[0]?.importRevision ?? 0),
      refs: result.References,
      responses: (
        await c.query(
          "select * from campus.responses where language='ru' order by day",
        )
      ).rows as Publication[],
      periods: await crises(id, 180, c),
    };
    const groupWorks = (
      await c.query("select id from homework where group_id=$1 order by id", [
        id,
      ])
    ).rows.map((r) => ({ group: id, id: r.id }));
    works.push(...groupWorks);
    const pending = changes.filter((ch) => +ch.fields.day >= d);
    const proposals = new Set(allowed.map(key));
    for (const member of roster.length ? roster : [null]) {
      const semester = member
        ? semesterVariant(
            g.snapshot,
            member,
            g.personnel_version,
            g.course_version,
          )
        : null;
      const variant = member?.variant_no ?? 0;
      const countryAt = (n: number) => semester?.at(n).country ?? g.snapshot;
      const items = [];
      let rendered: Change[];
      try {
        rendered = renderEdition(
          base,
          { ...document, changes: pending },
          { variant, countryAt },
          180,
        );
      } catch {
        throw new MaterialError(
          422,
          "variant." + variant + ".references",
          "REF",
        );
      }
      for (const { sheet, fields: f } of rendered) {
        if (!proposals.has(key({ sheet, fields: f })) && !cmd.restore) continue;
        items.push({
          sheet,
          id: f.id,
          day: +f.day,
          text: [f["by_" + lang], f["title_" + lang], f["body_" + lang]]
            .filter(Boolean)
            .join("\n"),
        });
      }
      for (const { sheet, fields: f } of allowed) {
        if (sheet === "Jobs") {
          const day = Math.max(d, +f.first_day);
          const job = offer(f, day, variant, document.periods);
          if (!job) fail("Jobs." + f.id);
          items.push({
            sheet,
            id: f.id,
            day,
            text:
              f["title_" + lang] +
              " · " +
              job!.salary_min +
              "–" +
              job!.salary_max +
              " KAT",
          });
        } else if (sheet === "Companies") {
          items.push({
            sheet,
            id: f.id,
            day: d,
            text: [
              f["name_" + lang],
              ...[
                "employee_count",
                "average_salary",
                "authorized_capital",
                "net_profit",
                "balance",
              ].map(
                (k) =>
                  k + " · " + f[k] + (k === "employee_count" ? "" : " KAT"),
              ),
            ].join("\n"),
          });
        } else if (sheet === "Production")
          items.push({
            sheet,
            id: f.id,
            day: Math.max(d, interval(sheet, f, g.origin)[0]),
            text: [
              f["product_" + lang],
              f.volume + " " + f.unit,
              f.resource,
              f.funding + " KAT",
              f["relation_" + lang],
            ]
              .filter(Boolean)
              .join(" · "),
          });
      }
      previews.push({ group: id, variant, items });
    }
    const hashes = Object.fromEntries(
      materialSheets.flatMap((s) =>
        prior[s].map((f) => [s + "/" + f.id, checksum(f)]),
      ),
    );
    targets.push({
      id,
      parent: parent.id,
      document,
      hashes,
      dependency: checksum([
        g.snapshot,
        g.course_version,
        g.personnel_version,
        roster,
        groupWorks,
        base.Facts,
      ]),
      delta,
    });
  }
  if (!affected.size) fail("changes");
  return {
    base: current.catalogue.revision,
    targets,
    works,
    previews,
    affectedDays: [...affected].sort((a, b) => a - b),
  };
}
type Plan = Awaited<ReturnType<typeof plan>>;
type Stored = { cmd: Stage; plan: Plan; lang: Lang };
function compare(before: Plan, after: Plan) {
  if (checksum(before) === checksum(after)) return;
  const list: ConflictRow[] = [];
  for (const info of after.targets) {
    const initial = before.targets.find((t) => t.id === info.id)!;
    for (const k of new Set([
      ...Object.keys(info.hashes),
      ...Object.keys(initial.hashes),
    ])) {
      if (initial.hashes[k] === info.hashes[k]) continue;
      const [sheet, id] = k.split("/");
      list.push({ sheet, id, group: info.id });
    }
  }
  throw new Stale(list);
}
async function expire(c: PoolClient) {
  await c.query(
    "update course_packet set status='expired',payload=null where status='checked' and expires_at<=now()",
  );
}
function receipt(id: string, digest: string, expiresAt: Date, stored: Stored) {
  const { cmd, plan } = stored;
  const added = plan.targets[0].delta.filter(
    (ch) => !plan.targets[0].hashes[key(ch)],
  ).length;
  return {
    batchId: id,
    digest,
    expiresAt,
    errors: [],
    baseRevision: cmd.baseRevision,
    groups: cmd.groups,
    effectiveDay: cmd.effectiveDay,
    added,
    updated: plan.targets[0].delta.length - added,
    unchanged: cmd.unchanged,
    affectedDays: plan.affectedDays,
    works: plan.works,
    previews: plan.previews,
    idMap: cmd.idMap ?? {},
  };
}
export async function stage(
  c: PoolClient,
  user: string,
  cmd: Stage,
  lang: Lang,
) {
  ids.parse(cmd.groups);
  await expire(c);
  await lock(c, user, [cmd.source, ...cmd.groups]);
  await c.query("select pg_advisory_xact_lock(hashtext($1))", [
    user + cmd.requestId,
  ]);
  const existing = (
    await c.query(
      "select * from course_packet where owner_id=$1 and request_id=$2",
      [user, cmd.requestId],
    )
  ).rows[0];
  if (existing) {
    if (existing.command_hash !== cmd.command || existing.status !== "checked")
      throw new Stale();
    return {
      status: 200,
      data: receipt(
        existing.id,
        existing.digest,
        existing.expires_at,
        existing.payload,
      ),
    };
  }
  const prepared = await plan(c, user, cmd, lang);
  if (cmd.baseRevision !== prepared.base) throw new Stale();
  const payload = { cmd, plan: prepared, lang };
  const digest = checksum(payload);
  const saved = (
    await c.query(
      "insert into course_packet(owner_id,source_group,request_id,command_hash,digest,payload,created_at,expires_at) values($1,$2,$3,$4,$5,$6,now(),now()+interval '30 minutes') returning id,expires_at",
      [
        user,
        cmd.source,
        cmd.requestId,
        cmd.command,
        digest,
        JSON.stringify(payload),
      ],
    )
  ).rows[0];
  return {
    status: 201,
    data: receipt(saved.id, digest, saved.expires_at, payload),
  };
}
export async function publication(
  user: string,
  action: z.infer<typeof actionSchema>,
  lang: Lang,
) {
  return releaseTransaction(async (c) => {
    const hash = checksum(action);
    if (action.action === "validate") {
      if (Boolean(action.version) === Boolean(action.restore)) fail("version");
      let changes: Change[] = [];
      let importRevision: number | undefined;
      if (action.version) {
        const item = (
          await c.query(
            "select changes,revision from course_import where id=$1 and owner_id=$2 and course_id=$3",
            [action.version, user, action.source],
          )
        ).rows[0];
        if (!item) missing();
        importRevision = item.revision;
        changes = item.changes;
      }
      return stage(
        c,
        user,
        { ...action, changes, importRevision, command: hash, unchanged: 0 },
        lang,
      );
    }
    await lock(
      c,
      user,
      action.action === "publish"
        ? [action.source, ...action.groups]
        : [action.source],
    );
    const row = (
      await c.query(
        "select *,expires_at>now() as valid from course_packet where id=$1 and owner_id=$2 and source_group=$3 for update",
        [action.batchId, user, action.source],
      )
    ).rows[0];
    if (!row) missing();
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [
      user + action.requestId,
    ]);
    const previous = (
      await c.query(
        "select command_hash,result from course_packet_action where owner_id=$1 and request_id=$2",
        [user, action.requestId],
      )
    ).rows[0];
    if (previous) {
      if (hash !== previous.command_hash) throw new Stale();
      return { status: 200, data: previous.result };
    }
    if (row.status !== "checked") throw new Stale([], "batchId");
    if (!row.valid) {
      await expire(c);
      return { status: 409, data: { code: "CONFLICT", path: "expiresAt" } };
    }
    const versions: { group: string; revision: string }[] = [];
    if (action.action === "publish") {
      const stored: Stored = row.payload;
      const { cmd } = stored;
      if (
        action.digest !== row.digest ||
        checksum(stored) !== action.digest ||
        cmd.baseRevision !== action.baseRevision ||
        action.effectiveDay !== cmd.effectiveDay ||
        checksum(action.groups) !== checksum(cmd.groups)
      )
        throw new Stale([], "digest");
      for (const t of stored.plan.targets) {
        const info = await group(c, user, t.id, false);
        if (info.parent.id !== t.parent || info.draft) {
          const now = overlay(
            await baseline(c, info),
            info.material.deliveries?.[0]?.changes ?? [],
          );
          const modified: ConflictRow[] = [];
          const keys = new Set(Object.keys(t.hashes));
          for (const sheet of materialSheets)
            for (const f of now[sheet]) {
              const k = sheet + "/" + f.id;
              keys.delete(k);
              if (t.hashes[k] !== checksum(f))
                modified.push({ sheet, id: f.id, group: t.id });
            }
          for (const k of keys) {
            const [sheet, id] = k.split("/");
            modified.push({ sheet, id, group: t.id });
          }
          throw new Stale(modified);
        }
      }
      const live = await plan(c, user, cmd, stored.lang).catch((e) => {
        if (e instanceof MaterialError && e.status === 422)
          throw new Stale([], e.field);
        throw e;
      });
      compare(stored.plan, live);
      for (const t of live.targets) {
        await (await import("./homework-release")).archiveLegacyWork(c, t.id);
        const verifyRuns = await (
          await import("./scenario-preview")
        ).guardPublication(c, user, t.id, cmd.effectiveDay);
        const revision = (
          await c.query(
            "insert into course_revision(owner_id,parent_id,group_id,effective_day,status) values($1,$2,$3,$4,'draft') returning id",
            [user, t.parent, t.id, cmd.effectiveDay],
          )
        ).rows[0].id;
        await c.query(
          "insert into course_delivery(revision_id,packet_id,document) values($1,$2,$3)",
          [revision, row.id, JSON.stringify(t.document)],
        );
        await c.query(
          "update course_revision set status='checked',revision=revision+1 where id=$1",
          [revision],
        );
        await c.query(
          "update course_revision set status='published',revision=revision+1 where id=$1",
          [revision],
        );
        await c.query(
          "insert into course_binding(group_id,effective_day,revision_id) values($1,$2,$3)",
          [t.id, cmd.effectiveDay, revision],
        );
        await verifyRuns?.();
        await (await import("./homework-release")).refreshReleasedWork(c, t.id);
        versions.push({ group: t.id, revision });
      }
    }
    const status = action.action === "publish" ? "published" : "cancelled";
    const data = { status, versions, idMap: row.payload.cmd.idMap ?? {} };
    await c.query(
      "update course_packet set status=$2,payload=null where id=$1",
      [row.id, status],
    );
    await c.query(
      "insert into course_packet_action(owner_id,request_id,action,packet_id,command_hash,result) values($1,$2,$3,$4,$5,$6)",
      [
        user,
        action.requestId,
        action.action,
        row.id,
        hash,
        JSON.stringify(data),
      ],
    );
    return { status: action.action === "publish" ? 201 : 200, data };
  });
}
