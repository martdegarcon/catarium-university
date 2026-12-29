import type { PoolClient, Pool } from "pg";
import type { Locale } from "@/app/[lang]/dictionaries";
import initial from "@/db/course-pilot.json";

export const languages = ["ru", "en", "zh"] as const;
export type Article = {
  day: number;
  author_role: string;
  object_id: string;
  object_type: string;
} & Record<
  Locale,
  { title: string; body: string; raw: string; author: string }
>;
type Post = {
  day: number;
  author_role: string;
  object_id: string;
  choices: string[][];
  clock: string;
};
export type Pilot = {
  editorial?: import("./catalog-runtime").Editorial;
  deliveries?: import("./course-delivery").Delivery[];
  rendered?: import("./exchange-check").Change[];
  News: Record<string, Article>;
  Posts: Record<string, Post>;
  Documents: typeof initial.Documents;
  References: typeof initial.References;
  Facts: typeof initial.Facts;
};
export const baseCourse: Pilot = initial;
export function postText(post: Post, choice: number, locale: Locale) {
  return post.choices[choice][languages.indexOf(locale)];
}

export function applyText(p: Pilot, changes: NonNullable<Pilot["rendered"]>) {
  for (const { sheet, fields: f } of changes) {
    const [key, choice] = f.id.split("#");
    for (const [i, l] of languages.entries()) {
      if (sheet === "News" && p.News[key]) {
        p.News[key][l].title = f["title_" + l];
        p.News[key][l].body = f["body_" + l];
      }
      if (sheet === "Posts" && p.Posts[key])
        p.Posts[key].choices[+(choice || 1) - 1][i] = f["body_" + l];
    }
  }
}

// A version contains only its changes. The nearest ancestor wins for each stable ID.
export async function courseAt(
  c: Pool | PoolClient,
  group: string | null,
  day: number,
  revision?: string,
): Promise<Pilot> {
  const {
    rows: [r],
  } = await c.query(
    `with recursive lineage as (
 select id,parent_id,0 depth from course_revision where id=coalesce($3::uuid,
 (select revision_id from course_binding where group_id=$1 and effective_day<=$2 order by effective_day desc limit 1),
 (select id from course_revision where parent_id is null))
 union all select r.id,r.parent_id,l.depth+1 from lineage l join course_revision r on r.id=l.parent_id
 ), material as (select distinct on(kind,stable_id) kind,stable_id,payload,depth from lineage join course_record on revision_id=id order by kind,stable_id,depth)
 select jsonb_object_agg(kind,records) pilot,
 (select array_agg(kind||'/'||stable_id) from material where depth < (select max(depth) from lineage)) local_rows,
 (select array_agg(kind||'/'||stable_id) from material where depth < (
 select min(l.depth) from lineage l join course_delivery d on d.revision_id=l.id)) overrides,
 (select jsonb_agg(d.document order by l.depth) from lineage l join course_delivery d on d.revision_id=l.id) deliveries from (select kind,jsonb_object_agg(stable_id,payload) records from material group by kind) q`,
    [group, day, revision ?? null],
  );
  if (!r.pilot?.News || !r.pilot?.Posts || !r.pilot?.Documents)
    throw Error("Missing course materials");
  if (r.deliveries) {
    const deliveries: NonNullable<Pilot["deliveries"]> = r.deliveries;
    // A subsequent single-record revision wins over the inherited exchange row.
    const replaced = new Set<string>(r.overrides ?? []);
    const current = deliveries[0];
    current.changes = current.changes.filter(
      ({ sheet, fields }) =>
        !replaced.has(sheet + "/" + fields.id.split("#")[0]),
    );
    r.pilot.deliveries = deliveries;
  }
  const { applyCatalog } = await import("./catalog-runtime");
  await applyCatalog(c, group, r.pilot, r.local_rows ?? []);
  if (revision && r.pilot.deliveries)
    applyText(r.pilot, r.pilot.deliveries[0].changes);
  return r.pilot;
}
