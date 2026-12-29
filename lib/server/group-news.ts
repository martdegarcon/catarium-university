import type { Pool, PoolClient } from "pg";
import type { NewsPlan, PublishedNews } from "../news-import";
import { db } from "./db";
import { groupDay, groupOrigin, today } from "./study";

type Query = Pool | PoolClient;
export async function newsEdition(c: Query, group: string) {
  const {
    rows: [row],
  } = await c.query<{
    revision: number;
    plan: (NewsPlan & { origin: string }) | null;
  }>(
    "select revision,plan from group_news_edition where group_id=$1 order by revision desc limit 1",
    [group],
  );
  return {
    revision: row?.revision ?? 0,
    plan: row?.plan ? { ...row.plan, revision: row.revision } : null,
  };
}
export async function feedFor(
  group?: string,
  c: Query = db(),
): Promise<PublishedNews | null> {
  if (!group) return null;
  const { frozenSources } = await import("./release-data");
  const saved = await frozenSources();
  if (saved) return saved.groupNews ?? null;
  return (await newsEdition(c, group)).plan;
}
export async function teacherNews(
  user: string,
  group: string,
  client?: PoolClient,
) {
  const c = client ?? db();
  const {
    rows: [g],
  } = await c.query<{
    name: string;
    day: number;
    last: number;
    origin: string;
    variants: number[];
  }>(
    `select g.name,${groupDay} as day,least(180,t.ends-${groupOrigin}+1) as last,${groupOrigin}::text as origin,
 array(select a.variant_no from study_assignments a where a.group_id=g.id order by a.variant_no) as variants
 from study_groups g join study_terms t on t.id=g.term join users u on u.id=g.teacher_id
 where g.id=$1 and g.teacher_id=$2 and u.role='teacher' and t.ends>=${today} ${client ? "for update of g" : ""}`,
    [group, user],
  );
  if (!g) return null;
  return { ...g, ...(await newsEdition(c, group)) };
}
