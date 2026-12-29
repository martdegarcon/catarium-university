import { exerciseText } from "./exercise-text";
import { db } from "./db";
import { report, type Roster } from "../gradebook";

// Keep the reviewed version and its comment in the journal until corrections are submitted.
export async function gradebook(
  teacher: string,
  group: string | null,
  locale = "ru",
) {
  const { rows } = await db().query<
    Omit<Roster, "works"> & {
      works: (Roster["works"][number] & { template: string; party?: string })[];
    }
  >(
    `
select g.id,g.name,g.term,
 coalesce((select json_agg(json_build_object('id',h.id,'title',coalesce(tv.conditions->($3::text)->>'title',h.spec->>'title'),'template',h.template,'party',h.spec->>'party','optional',h.optional,'due',h.due_at,'overdue',h.due_at<now()) order by h.due_at,h.published_at,h.id)
 from homework h left join homework_release hr on hr.homework_id=h.id
 left join template_version tv on (hr.template_id,hr.revision)=(tv.template_id,tv.revision)
 where h.group_id=g.id),'[]') works,
 coalesce((select json_agg(json_build_object('id',a.id,'login',u.login,'variant',a.variant_no,'locked',array(select work from course_locks where assignment=a.id union select homework_id from release_gap where assignment_id=a.id and restored is null),
 'paused',array(select d.homework_id from release_gap d join homework h on h.id=d.homework_id where d.assignment_id=a.id and h.due_at+(d.restored-d.started)>=now()),'latest',coalesce(r.attempts,'{}')) order by u.login,a.variant_no)
 from study_assignments a join users u on u.id=a.student_id
 left join lateral (
 select json_object_agg(x.homework_id,json_build_object('state',x.state,'grade',x.grade,'attempt',x.attempt,'submitted',x.submitted_at,'late',coalesce(x.submitted_at>h.due_at,false),'reviewed',x.reviewed_at,'comment',x.comment)) attempts
 from (select distinct on (homework_id) homework_id,state,grade,attempt,submitted_at,reviewed_at,comment from homework_attempts
 where assignment_id=a.id and group_id=g.id and (state <> 'draft' or attempt=1) order by homework_id,attempt desc) x join homework h on h.id=x.homework_id
 ) r on true where a.group_id=g.id),'[]') students
 from study_groups g join study_terms t on t.id=g.term
 where g.teacher_id=$1 and ($2::uuid is null or g.id=$2)
 order by (now() at time zone 'Europe/Moscow')::date between t.starts and t.ends desc,g.term desc,g.name,g.id`,
    [teacher, group, locale],
  );
  const optional =
    locale === "en"
      ? " · Optional"
      : locale === "zh"
        ? " · 选交"
        : " · Дополнительное";
  return rows.map((row) =>
    report({
      ...row,
      works: row.works.map(({ template, party, ...work }) => {
        const { title } = exerciseText(
          { id: template, party, title: work.title, prompt: "", fields: [] },
          locale,
        );
        return { ...work, title: title + (work.optional ? optional : "") };
      }),
    }),
  );
}
