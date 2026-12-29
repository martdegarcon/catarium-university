import type { PoolClient } from "pg";
import {
  builtinId,
  original,
  ScenarioError,
  type Rules,
  type Version,
  type Scenario,
} from "./scenario-rules";
import { isProject } from "./crisis";
import type { Offer } from "./market";
export type Period = Scenario &
  Version & { id: string; builtin: boolean; next_id: string | null };
export function marketEffect(r: Rules) {
  const h = r.hide;
  return (
    r.payDeltaPct !== 0 ||
    h.mode === "fixed" ||
    (h.mode === "count" && h.count > 0) ||
    (h.mode === "percent" && h.percent > 0)
  );
}
export function targets(r: Rules, job: Offer) {
  return (
    marketEffect(r) &&
    (r.companyIds === "all" || r.companyIds.includes(job.company_id)) &&
    r.employment.includes(isProject(job) ? "project" : "regular")
  );
}
export function sameMarket(a: Rules, b: Rules) {
  const ids = b.companyIds;
  return (
    marketEffect(a) &&
    marketEffect(b) &&
    a.employment.some((v) => b.employment.includes(v)) &&
    (a.companyIds === "all" ||
      ids === "all" ||
      a.companyIds.some((id) => ids.includes(id)))
  );
}
export async function periods(
  c: PoolClient,
  group: string,
  start: number,
  end = 181,
) {
  const { rows } = await c.query<Period>(
    `select id,version_id as "versionId",template_id as "templateId",revision,starts,ends,rules,translations,builtin,news,next_id
 from scenario_period where group_id=$1 and starts<$3 and $2<ends order by starts,id`,
    [group, start, end],
  );
  for (const row of rows)
    if (row.builtin) row.translations = original.translations;
  // Historical rows remain readable during a rolling upgrade.
  const legacy = await c.query(
    "select starts,ends from scenario_crises where group_id=$1 and starts<$3 and $2<ends",
    [group, start, end],
  );
  for (const old of legacy.rows)
    if (!rows.some((v) => v.builtin && v.starts === old.starts))
      rows.push({
        ...original,
        ...old,
        id: builtinId,
        builtin: true,
        news: {},
        next_id: null,
      });
  return rows;
}
export function checkPeriod(
  all: Period[],
  version: Version,
  current: number,
  start: number,
  end: number,
  replace?: string,
  confirm = false,
) {
  if (replace) {
    const old = all.find((r) => r.id === replace);
    if (
      !old ||
      old.next_id ||
      old.starts > current ||
      start <= current ||
      start >= old.ends ||
      old.versionId === version.versionId ||
      (old.builtin && version === original)
    )
      throw new ScenarioError("STALE", "replaceRunId", 409);
  }
  for (const r of all) {
    if (r.id === replace || r.ends <= start || r.starts >= end) continue;
    if (version.translations.length && r.translations.length)
      throw new ScenarioError(
        "SLOT",
        "translations",
        confirm ? 409 : 422,
        Math.max(1, r.starts - start + 1),
      );
    if (sameMarket(version.rules, r.rules))
      throw new ScenarioError("BUSY", "startDay", 409);
  }
}
export async function builtinVersion(c: PoolClient, user: string) {
  await c.query(
    "insert into scenario_template(owner_id,current_revision,builtin) values($1,1,true) on conflict do nothing",
    [user],
  );
  const template = (
    await c.query(
      "select id from scenario_template where owner_id=$1 and builtin",
      [user],
    )
  ).rows[0].id;
  await c.query(
    "insert into scenario_version(template_id,revision,rules,translations) values($1,1,$2,$3) on conflict do nothing",
    [
      template,
      JSON.stringify(original.rules),
      JSON.stringify(original.translations),
    ],
  );
  return (
    await c.query(
      "select id from scenario_version where template_id=$1 and revision=1",
      [template],
    )
  ).rows[0].id as string;
}
