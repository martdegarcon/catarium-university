import { readFileSync } from "node:fs";
export async function seedCourse(c) {
  const pilot = readFileSync(
    new URL("./course-pilot.json", import.meta.url),
    "utf8",
  );
  await c.query(
    `with base as (
 insert into course_revision(status) values ('published') on conflict do nothing returning id)
 insert into course_record(revision_id,kind,stable_id,payload)
 select base.id,k.key,r.key,r.value from base cross join jsonb_each($1::jsonb) k cross join lateral jsonb_each(k.value) r`,
    [pilot],
  );
}
