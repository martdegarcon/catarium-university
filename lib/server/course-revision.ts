import type { PoolClient } from "pg";
import { z } from "zod";
import type { Country } from "./politics-snapshot";
import { courseAt, languages, type Pilot } from "./course-data";
import { groupDay, groupOrigin, today } from "./study";
import { checksum } from "./release-data";
import { releaseTransaction } from "./homework-release";

export class MaterialError extends Error {
  constructor(
    public status: number,
    public field: string,
    public code: string,
  ) {
    super(code);
  }
}
function conflict(): never {
  throw new MaterialError(409, "revision", "CONFLICT");
}
export function readonlyField(field: string): never {
  throw new MaterialError(422, field, "READ_ONLY");
}
const selector = z.object({
  kind: z.enum(["News", "Posts"]),
  id: z.string().min(1).max(80),
  choice: z.int().nonnegative(),
});
export type Selector = z.infer<typeof selector>;
const text = z.string().trim().min(1).max(32000);
const content = z.strictObject({ title: text.optional(), body: text });
export const input = selector
  .extend({ ru: content, en: content, zh: content })
  .strict();
export type Change = z.infer<typeof input>;
const target = z.strictObject({
  group: z.uuid(),
  baseRevision: z.uuid(),
  revision: z.int().nonnegative(),
  requestId: z.uuid(),
});
export const command = z.discriminatedUnion("action", [
  target.extend({ action: z.literal("save"), row: input }),
  target.extend({ action: z.literal("restore"), source: z.uuid() }),
  target.extend({ action: z.literal("check") }),
  target.extend({
    action: z.literal("publish"),
    batchId: z.uuid(),
    digest: z.string().length(64),
  }),
]);
export type Command = z.infer<typeof command>;
export function lines(p: Pilot) {
  const list = [];
  for (const [id, n] of Object.entries(p.News)) {
    const value = (lang: (typeof languages)[number]) => ({
      title: n[lang].title,
      body: n[lang].body,
    });
    list.push({
      kind: "News" as const,
      id,
      day: n.day,
      role: n.author_role,
      choice: 0,
      ru: value("ru"),
      en: value("en"),
      zh: value("zh"),
    });
  }
  for (const [id, n] of Object.entries(p.Posts))
    for (const [choice, v] of n.choices.entries())
      list.push({
        kind: "Posts" as const,
        id,
        day: n.day,
        role: n.author_role,
        choice,
        ru: { body: v[0] },
        en: { body: v[1] },
        zh: { body: v[2] },
      });
  return list.sort(
    (a, b) =>
      a.day - b.day ||
      a.kind.localeCompare(b.kind) ||
      a.id.localeCompare(b.id) ||
      a.choice - b.choice,
  );
}
export function references(country: Country, p: Pilot) {
  const uni = new Map<string, string>();
  for (const person of country.people)
    for (const ed of person.education)
      if (ed.university_uuid && ed.university?.name)
        uni.set(ed.university_uuid, ed.university.name);
  return [
    ...country.people.map((x) => ["politician", x.uuid, x.name]),
    ...country.parties.map((x) => ["party", x.uuid, x.name]),
    ...[...uni].map(([id, name]) => ["university", id, name]),
    ...lines(p)
      .filter((x) => x.choice === 0)
      .map((x) => ["role", x.kind + "/" + x.id, x.role]),
  ].sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
}
export async function group(
  c: PoolClient,
  actor: string,
  id: string,
  lock: boolean,
) {
  const {
    rows: [g],
  } = await c.query(
    `select g.id,g.name,g.personnel_version,g.course_version, ${groupDay} as day,${groupOrigin}::text origin,t.ends-${groupOrigin}+1 last,t.ends<${today} closed,t.snapshot
 from study_groups g join study_terms t on t.id=g.term join users u on u.id=g.teacher_id
 where g.id=$1 and u.id=$2 and u.role='teacher' and not u.blocked ${lock ? "for update of g" : ""}`,
    [id, actor],
  );
  if (!g) throw new MaterialError(404, "group", "NOT_FOUND");
  const { rows: history } = await c.query(
    `select id,effective_day as day from course_revision where status='published' and
 (parent_id is null or (group_id=$1 and owner_id=$2)) order by effective_day desc nulls last`,
    [id, actor],
  );
  const {
    rows: [draft],
  } = await c.query(
    `select r.*,b.id batch,b.digest,b.expires_at>now() valid from course_revision r
 left join import_batch b on b.revision_id=r.id and b.status='checked' where r.owner_id=$1 and r.group_id=$2 and r.status<>'published'`,
    [actor, id],
  );
  const parent = history[0];
  const next = Math.max(g.day, parent.day ?? 0) + 1;
  const base = await courseAt(c, id, g.day, parent.id);
  const material = draft ? await courseAt(c, id, g.day, draft.id) : base;
  return { g, history, draft, parent, next, base, material };
}
export async function view(actor: string, id: string) {
  return releaseTransaction(async (c) => {
    await c.query("set transaction isolation level repeatable read, read only");
    const { g, history, draft, parent, next, base, material } = await group(
      c,
      actor,
      id,
      false,
    );
    const rows = lines(material),
      original = lines(base);
    return {
      group: g.id,
      name: g.name,
      origin: g.origin,
      baseRevision: parent.id,
      revision: draft?.revision ?? 0,
      status:
        draft?.status === "checked" && !draft.valid
          ? "draft"
          : (draft?.status ?? "published"),
      batchId: draft?.valid ? draft.batch : null,
      digest: draft?.digest,
      history,
      day: g.day,
      effectiveDay: draft?.effective_day ?? next,
      rows: rows.map((r, i) => ({
        ...r,
        editable:
          !g.closed &&
          r.day >= next &&
          r.day <= g.last &&
          !(r.id === "company-2" || r.id === "mark-berezin-2"),
        changed: checksum(r) !== checksum(original[i]),
      })),
      references: references(g.snapshot, material),
      documents: material.Documents,
    };
  });
}
export type View = Awaited<ReturnType<typeof view>>;

function apply(p: Pilot, row: Change) {
  if (
    !lines(p).some(
      (x) => x.kind === row.kind && x.id === row.id && x.choice === row.choice,
    )
  )
    readonlyField("id");
  if (row.kind === "Posts" && ["company-2", "mark-berezin-2"].includes(row.id))
    readonlyField("body");
  for (const [i, l] of languages.entries()) {
    if (row.kind === "News") {
      const value = row[l];
      if (!value.title) throw new MaterialError(422, "title_" + l, "INVALID");
      Object.assign(p.News[row.id][l], value);
    } else {
      if (row[l].title !== undefined) readonlyField("title_" + l);
      p.Posts[row.id].choices[row.choice][i] = row[l].body;
    }
  }
}
function changes(base: Pilot, material: Pilot) {
  return (["News", "Posts"] as const).flatMap((kind) =>
    Object.entries(material[kind])
      .filter(([id, v]) => checksum(v) !== checksum(base[kind][id]))
      .map(([id, payload]) => ({ kind, id, payload })),
  );
}

export async function changeCourse(
  actor: string,
  cmd: Command,
  wholeFile?: string,
) {
  return releaseTransaction(async (c) => {
    const { g, history, draft, parent, base, material, next } = await group(
      c,
      actor,
      cmd.group,
      true,
    );
    const hash = checksum([cmd, wholeFile ?? null]);
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [
      actor + cmd.requestId,
    ]);
    const {
      rows: [prior],
    } = await c.query(
      "select * from course_command where actor=$1 and request_id=$2",
      [actor, cmd.requestId],
    );
    if (prior) {
      if (prior.digest !== hash) conflict();
      return {
        created: false,
        id: prior.revision_id,
        status: prior.result,
        revision: prior.revision,
      };
    }
    if (
      g.closed ||
      parent.id !== cmd.baseRevision ||
      cmd.revision !== (draft?.revision ?? 0) ||
      (draft && draft.parent_id !== parent.id)
    )
      conflict();
    const editing = cmd.action === "save" || cmd.action === "restore";
    let working = structuredClone(material);
    if (cmd.action === "save") {
      const table = material[cmd.row.kind];
      if (!Object.hasOwn(table, cmd.row.id)) readonlyField("id");
      const existing = table[cmd.row.id];
      if (existing.day < next || existing.day > g.last)
        throw new MaterialError(409, "day", "ALREADY_OPEN");
      apply(working, cmd.row);
    }
    if (cmd.action === "restore") {
      if (!history.some((r) => r.id === cmd.source)) readonlyField("source");
      const old = await courseAt(c, g.id, g.day, cmd.source);
      working = structuredClone(base);
      for (const kind of ["News", "Posts"] as const)
        for (const [key, value] of Object.entries(old[kind]))
          if (value.day >= next && value.day <= g.last)
            Object.assign(working[kind][key], value);
      if (!changes(base, working).length)
        throw new MaterialError(422, "source", "UNCHANGED");
    }
    const delta = changes(base, working);
    const effectiveDay = editing ? next : draft?.effective_day;
    if (!delta.length && !editing)
      throw new MaterialError(422, "row", "UNCHANGED");
    if (
      (delta.length && effectiveDay < next) ||
      delta.some((x) => x.payload.day > g.last || x.payload.day < next)
    )
      throw new MaterialError(409, "day", "ALREADY_OPEN");
    const digest = checksum([parent.id, delta]);
    const status = editing
      ? "draft"
      : cmd.action === "check"
        ? "checked"
        : "published";
    if (!editing && !draft) conflict();
    if (
      cmd.action === "publish" &&
      (!draft.valid ||
        draft.status !== "checked" ||
        draft.batch !== cmd.batchId ||
        digest !== cmd.digest ||
        digest !== draft.digest)
    )
      conflict();
    const data = draft
      ? await c.query(
          "update course_revision set status=$2,revision=revision+1,effective_day=$3 where id=$1 returning id,revision",
          [draft.id, status, delta.length ? effectiveDay : draft.effective_day],
        )
      : await c.query(
          "insert into course_revision(owner_id,parent_id,group_id,effective_day,status) values($1,$2,$3,$4,'draft') returning id,revision",
          [
            actor,
            parent.id,
            g.id,
            delta.length ? effectiveDay : Math.min(180, next),
          ],
        );
    const { id, revision } = data.rows[0];
    if (editing) {
      await c.query("delete from course_record where revision_id=$1", [id]);
      await c.query(
        `insert into course_record(revision_id,kind,stable_id,payload) select $1,kind,id,payload from jsonb_to_recordset($2) v(kind text,id text,payload jsonb)`,
        [id, JSON.stringify(delta)],
      );
    }
    await c.query(
      "update import_batch set status=$2 where revision_id=$1 and status='checked'",
      [id, status === "published" ? "published" : "cancelled"],
    );
    if (status === "checked")
      await c.query(
        "insert into import_batch(owner_id,base_revision,digest,status,expires_at,revision_id) values($1,$2,$3,'checked',now()+interval '30 minutes',$4)",
        [actor, parent.id, digest, id],
      );
    if (status === "published") {
      const { archiveLegacyWork, refreshReleasedWork } = await import(
        "./homework-release"
      );
      await archiveLegacyWork(c, g.id);
      const verifyRuns = await (
        await import("./scenario-preview")
      ).guardPublication(c, actor, g.id, effectiveDay);
      await c.query(
        "insert into course_binding(group_id,effective_day,revision_id) values($1,$2,$3)",
        [g.id, effectiveDay, id],
      );
      await verifyRuns?.();
      await refreshReleasedWork(c, g.id);
    }
    await c.query(
      "insert into course_command(actor,request_id,operation,digest,revision_id,previous_revision,revision,result) values($1,$2,$3,$4,$5,$6,$7,$8)",
      [
        actor,
        cmd.requestId,
        cmd.action,
        hash,
        id,
        cmd.revision,
        revision,
        status,
      ],
    );
    return { id, status, revision, created: !draft };
  });
}
