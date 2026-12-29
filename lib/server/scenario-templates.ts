import type { PoolClient } from "pg";
import { z } from "zod";
import { checksum } from "./release-data";
import { group, MaterialError } from "./course-revision";
import { baseline } from "./exchange-content";
import { overlay } from "./exchange-check";
import {
  definition,
  original,
  builtinId,
  parse,
  validateDefinition,
  ScenarioError,
  type Version,
  token,
  locales,
} from "./scenario-rules";

export const groupSchema = z.strictObject({ groupId: z.uuid() });
const common = definition.extend({ requestId: z.uuid(), groupId: z.uuid() });
const save = z.discriminatedUnion("action", [
  common.extend({ action: z.literal("create"), revision: z.literal(0) }),
  common.extend({
    action: z.literal("edit"),
    templateId: z.uuid(),
    revision: z.int().positive(),
  }),
  common.extend({
    action: z.literal("copy"),
    sourceVersionId: z.union([z.uuid(), z.literal(builtinId)]),
    revision: z.literal(0),
  }),
]);
const current = `select t.id as "templateId",v.id as "versionId",v.revision,v.rules,v.translations
 from scenario_template t join scenario_version v on v.template_id=t.id and v.revision=t.current_revision where t.owner_id=$1 and not t.builtin`;
export async function currentVersion(
  c: PoolClient,
  user: string,
  id: string,
  lock = false,
) {
  const row = (
    await c.query<Version>(
      current + " and v.id=$2" + (lock ? " for update of t" : ""),
      [user, id],
    )
  ).rows[0];
  if (!row) throw new ScenarioError("MISSING", "versionId", 404);
  return row;
}
export async function scenarioGroup(
  c: PoolClient,
  user: string,
  id: string,
  lock = false,
) {
  if (lock)
    await c.query(
      "select id from study_groups where id=$1 and teacher_id=$2 for update",
      [id, user],
    );
  const state = await group(c, user, id, false).catch((e) => {
    if (e instanceof MaterialError && e.status === 404)
      throw new ScenarioError("MISSING", "groupId", 404);
    throw e;
  });
  if (state.g.closed) throw new ScenarioError("TERM", "groupId", 409);
  return state;
}
export async function resources(
  c: PoolClient,
  state: Awaited<ReturnType<typeof scenarioGroup>>,
  material = state.base,
) {
  const base = await baseline(c, { ...state, material });
  const rows = overlay(base, material.deliveries?.[0]?.changes ?? []);
  const selectable = rows.References.filter(
    (f) => f.type === "role" || f.type === "fact",
  );
  const jobFields = {
    salary_min: ["от", "min", "下限"],
    salary_max: ["до", "max", "上限"],
    title: ["название", "title", "职位名称"],
    closing: ["окончание приёма", "closing date", "截止日期"],
  };
  for (const job of rows.Jobs)
    for (const [field, labels] of Object.entries(jobFields)) {
      selectable.push({
        type: "fact",
        id: job.id + "." + field,
        valid_from: job.first_day,
        valid_to: job.last_day || "180",
        label_ru: job.title_ru + " · " + labels[0],
        label_en: job.title_en + " · " + labels[1],
        label_zh: job.title_zh + " · " + labels[2],
      });
    }
  return {
    rows,
    selectable,
    companies: rows.References.filter((f) => f.type === "company"),
  };
}
export async function templates(c: PoolClient, user: string, id: string) {
  const state = await scenarioGroup(c, user, id);
  const { companies, selectable } = await resources(c, state);
  const versions = (await c.query<Version>(current + " order by t.id", [user]))
    .rows;
  const runs = (
    await c.query<{
      id: string;
      name: string;
      starts: number;
      ends: number;
      revision: number;
      templateId: string;
      builtin: boolean;
      replaceable: boolean;
    }>(
      `select id,rules->>'name' as name,starts,ends,revision,template_id as "templateId",builtin,
    (starts<=$2 and ends>$2+1 and next_id is null) as replaceable from scenario_period where group_id=$1 and ends>$2 order by starts,id`,
      [id, state.g.day],
    )
  ).rows;
  return {
    versions,
    original,
    companies,
    selectable,
    day: state.g.day,
    origin: state.g.origin,
    last: Math.min(180, state.g.last),
    runs,
  };
}
export type Library = Awaited<ReturnType<typeof templates>>;

export async function recorded(
  c: PoolClient,
  actor: string,
  operation: string,
  cmd: { requestId: string },
  write: () => Promise<object>,
) {
  const args = [actor, operation, cmd.requestId];
  await c.query("select pg_advisory_xact_lock(hashtext($1))", [args.join("/")]);
  const hash = checksum(cmd);
  const old = (
    await c.query(
      "select command_hash,result from scenario_command where actor_id=$1 and operation=$2 and request_id=$3",
      args,
    )
  ).rows[0];
  if (old) {
    if (old.command_hash !== hash)
      throw new ScenarioError("STALE", "requestId", 409);
    return { status: 200, data: old.result };
  }
  const data = await write();
  await c.query(
    "insert into scenario_command(actor_id,operation,request_id,command_hash,result,created_at) values($1,$2,$3,$4,$5,now())",
    [...args, hash, JSON.stringify(data)],
  );
  return { status: 201, data };
}

export async function saveTemplate(c: PoolClient, user: string, body: unknown) {
  const cmd = parse(save, body);
  const state = await scenarioGroup(c, user, cmd.groupId, true);
  return recorded(c, user, "template." + cmd.action, cmd, async () => {
    let fixed = false;
    let id: string;
    if (cmd.action === "edit") {
      const existing = (
        await c.query<Version>(current + " and t.id=$2 for update of t", [
          user,
          cmd.templateId,
        ])
      ).rows[0];
      if (!existing) throw new ScenarioError("MISSING", "templateId", 404);
      if (existing.revision !== cmd.revision)
        throw new ScenarioError("STALE", "revision", 409);
      fixed = existing.rules.hide.mode === "fixed";
    } else if (cmd.action === "copy") {
      const source =
        cmd.sourceVersionId === builtinId
          ? original
          : await currentVersion(c, user, cmd.sourceVersionId);
      fixed = source.rules.hide.mode === "fixed";
    }
    validateDefinition(cmd, fixed);
    const { companies, selectable } = await resources(c, state);
    if (
      cmd.rules.companyIds !== "all" &&
      cmd.rules.companyIds.some((id) => !companies.some((co) => co.id === id))
    )
      throw new ScenarioError("FIELD", "rules.companyIds");
    const refs = new Set(selectable.map((r) => r.type + ":" + r.id));
    for (const [i, post] of cmd.translations.entries())
      for (const l of locales)
        for (const m of (post[l].title + "\n" + post[l].body).matchAll(token)) {
          if (!refs.has(m[1] + ":" + m[2]))
            throw new ScenarioError(
              "REF",
              "translations." + i + "." + l,
              422,
              i + 1,
            );
        }
    const revision = cmd.revision + 1;
    if (cmd.action === "edit") {
      id = cmd.templateId;
      await c.query(
        "update scenario_template set current_revision=$2 where id=$1",
        [id, revision],
      );
    } else {
      id = (
        await c.query(
          "insert into scenario_template(owner_id,current_revision) values($1,1) returning id",
          [user],
        )
      ).rows[0].id;
    }
    const version = (
      await c.query(
        "insert into scenario_version(template_id,revision,rules,translations) values($1,$2,$3,$4) returning id",
        [
          id,
          revision,
          JSON.stringify(cmd.rules),
          JSON.stringify(cmd.translations),
        ],
      )
    ).rows[0];
    return { templateId: id, versionId: version.id, revision };
  });
}
