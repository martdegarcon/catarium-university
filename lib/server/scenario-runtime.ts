import type { Pool, PoolClient } from "pg";
import { db } from "./db";
import { frozenSources } from "./release-data";
import type { Scenario } from "./scenario-rules";

export async function readRuns(
  c: Pool | PoolClient,
  group: string,
  day: number,
) {
  // The pre-course reference database used for regression checks has no authored runs.
  if (
    !(await c.query("select to_regclass('public.scenario_period') installed"))
      .rows[0].installed
  )
    return [];
  const rows = (
    await c.query<Scenario & { id: string }>(
      `select id,starts,ends,version_id as "versionId",rules,news from scenario_period where not builtin and group_id=$1 and starts<=$2 order by starts,id`,
      [group, day],
    )
  ).rows;
  if (!rows.length) return [];
  const additions = (
    await c.query(
      "select run_id, variant, articles from scenario_member_news where run_id=any($1)",
      [rows.map((r) => r.id)],
    )
  ).rows;
  for (const item of additions) {
    const row = rows.find((r) => r.id === item.run_id)!;
    for (const [d, slot] of Object.entries(row.news))
      if (item.articles[d]) slot.byVariant[item.variant] = item.articles[d];
  }
  return rows;
}
export async function authoredRuns(
  group: string | undefined,
  day: number,
  c?: Pool | PoolClient,
): Promise<Scenario[]> {
  if (!group) return [];
  const saved = await frozenSources();
  if (saved) return (saved.authored ?? []).filter((s) => s.starts <= day);
  return readRuns(c ?? db(), group, day);
}
