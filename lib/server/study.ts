import { readingEdition } from "./release-data";
import { courseRules } from "./semester-variant";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import type { PoolClient } from "pg";
import { db } from "./db";
import { generator } from "./variants.mjs";
import { snapshot } from "./politics-snapshot";

export const previewCookie = "catarium-preview";
export class StudyError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const today = "(now() at time zone 'Europe/Moscow')::date";
export const groupOrigin =
  "greatest(t.starts,(g.created_at at time zone 'Europe/Moscow')::date)";
export function previewCalendar(day: number) {
  return process.env.CATARIUM_MEDIA_PREVIEW === "1" && day <= 10;
}
// All readers use the group calendar, including students joining mid-course.
// The stored day is the floor set by a teacher. A hold blocks later releases.
export const groupDay = `greatest(g.news_day, least(
  180, least(${today},t.ends) - ${groupOrigin} + 1,
  (select min(stop.day) from campus.controls stop where stop.group_id=g.id and stop.hold and stop.day>=g.news_day)
))`;
export async function roleOf(id: string) {
  const {
    rows: [actor],
  } = await db().query("select role from users where id=$1", [id]);
  if (!actor) throw new StudyError(401, "Войдите снова");
  return actor.role as "teacher" | "student" | "admin";
}
export async function createGroup(
  c: PoolClient,
  teacher: string,
  name: string,
) {
  if (!name || name.length > 63 || /\p{Cc}/u.test(name))
    throw new StudyError(400, "Проверьте название группы");
  const now = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Europe/Moscow",
  });
  const year = now.slice(0, 4);
  const second = Number(now.slice(5, 7)) > 6;
  const term = year + (second ? "-2" : "-1");
  const dates = {
    starts: year + (second ? "-07-01" : "-01-01"),
    ends: year + (second ? "-12-31" : "-06-30"),
  };
  await c.query(
    "select pg_advisory_xact_lock_shared(hashtext('campus.catalog'))",
  );
  await c.query("select pg_advisory_xact_lock(hashtext($1))", [term]);
  if (
    !(await c.query("select 1 from study_terms where id=$1", [term])).rowCount
  ) {
    const country = await snapshot(c);
    generator(country.people);
    await c.query(
      "insert into study_terms(id,starts,ends,snapshot) values ($1,$2,$3,$4)",
      [term, dates.starts, dates.ends, country],
    );
  }
  const {
    rows: [group],
  } = await c.query(
    "insert into study_groups(teacher_id,name,term,personnel_version) values($1,$2,$3,1) on conflict do nothing returning id",
    [teacher, name, term],
  );
  if (!group)
    throw new StudyError(409, "Такая группа уже есть в этом семестре");
  return group.id as string;
}
export async function enroll(c: PoolClient, userId: string, code: unknown) {
  if (typeof code !== "string" || !/^[a-f0-9]{32}$/.test(code))
    throw new StudyError(422, "Проверьте ссылку группы");
  const {
    rows: [group],
  } = await c.query(
    `select g.id,g.term,g.course_version from study_groups g join study_terms t on t.id=g.term
     where g.invite_code=$1 and t.ends>=${today} for update of g`,
    [code],
  );
  if (!group)
    throw new StudyError(
      422,
      "Ссылка группы недействительна или семестр завершён",
    );
  courseRules(group.course_version, 1);
  await c.query("select pg_advisory_xact_lock(hashtext($1))", [group.term]);
  const { rows: assigned } = await c.query(
    `select student_id,group_id,signature,variant_no,
      (select jsonb_agg(jsonb_build_object('uuid',p->'uuid','parties',
        (select jsonb_agg(jsonb_build_object('political_party_uuid',m->'political_party_uuid','is_active',true))
          from jsonb_array_elements(p->'parties') m where m->>'is_active'='true')))
       from jsonb_array_elements(a.changes) p) as members
      from study_assignments a where a.term=$1`,
    [group.term],
  );
  const existing = assigned.find((a) => a.student_id === userId);
  if (existing?.group_id === group.id) return existing.variant_no;
  if (existing)
    throw new StudyError(
      409,
      "На этот семестр у вас уже есть группа и вариант",
    );
  const {
    rows: [term],
  } = await c.query("select snapshot from study_terms where id=$1", [
    group.term,
  ]);
  const pool = generator(term.snapshot.people);
  const variant = pool.next(
    randomUUID(),
    new Set(assigned.map((a) => a.signature)),
    new Set(assigned.map((a) => pool.partySignature(a.members ?? []))),
  );
  const number = 1 + Math.max(0, ...assigned.map((a) => a.variant_no));
  const {
    rows: [assignment],
  } = await c.query(
    `insert into study_assignments(student_id,group_id,term,variant_no,changes,signature)
 values ($1,$2,$3,$4,$5,$6) returning id`,
    [
      userId,
      group.id,
      group.term,
      number,
      JSON.stringify(variant.changes),
      variant.signature,
    ],
  );
  const { completeAssignment } = await import("./homework-release");
  const { enrollScenarios } = await import("./scenario-preview");
  await enrollScenarios(c, group.id, assignment.id);
  await completeAssignment(c, assignment.id);
  return number;
}
export async function studyContext(
  id: string,
  allowEdition = true,
  view: "course" | "media" = "course",
) {
  const role = await roleOf(id);
  if (role === "admin")
    throw new StudyError(403, "Только для участников курса");
  const preview = (await cookies()).get(previewCookie)?.value;
  const teacher = role === "teacher";
  const saved = teacher || !allowEdition ? null : await readingEdition();
  if (teacher && !preview) return { role, active: null };
  const {
    rows: [active],
  } = await db().query(
    `select a.id,a.group_id,a.variant_no,g.name,g.course_version,g.personnel_version,${groupOrigin}::text as origin,${groupDay} as news_day,a.term,u.login,t.starts::text,t.ends::text
 ${view === "media" && !saved ? ", (current_database()='catarium_demo' and g.term='2026-2' and g.name='Демонстрационная группа' and u.login in ('demo_student','demo_student2') and exists(select from users teacher where teacher.id=g.teacher_id and teacher.login='demo_course')) as showcase" : ""}
 from study_assignments a join study_groups g on g.id=a.group_id join study_terms t on t.id=a.term join users u on u.id=a.student_id
 where ${teacher ? "g.teacher_id=$1 and a.id::text=$2" : saved ? "a.student_id=$1 and a.id=$2" : `a.student_id=$1 and t.ends>=${today}`}
 order by t.starts limit 1`,
    teacher ? [id, preview] : saved ? [id, saved.assignment] : [id],
  );
  if (active) {
    if (saved)
      Object.assign(active, {
        news_day: saved.day,
        course_version: saved.course,
        personnel_version: saved.version,
        variant_no: saved.variant_no,
        origin: saved.origin,
        calendarStart: saved.origin,
        aventaStart: saved.origin,
      });
    // Only the demo's live media readers can look ahead. Timelines of individual
    // assignments, the active market, releases and crisis controls retain their day.
    if (active.showcase) {
      active.groupDay = active.news_day;
      active.news_day = 180;
      active.calendarStart = active.origin;
    }
    courseRules(active.course_version, active.news_day);
    // A published pilot keeps its original dates when the ten-day preview ends.
    if (
      previewCalendar(active.news_day) ||
      (!saved &&
        active.news_day >= 10 &&
        (
          await db().query(
            "select 1 from release_variant r join homework h on h.id=r.homework_id where r.assignment_id=$1 and h.template in ('country-01','media-01','labor-01') limit 1",
            [active.id],
          )
        ).rowCount)
    )
      active.calendarStart = active.origin;
    // The first story ships with the course, independently of the ten-day preview.
    active.aventaStart = active.origin;
    delete active.origin;
  }
  return { role, active: active ?? null };
}

export async function studentGroups(id: string) {
  const { rows } = await db().query(
    `select a.id,g.name,g.personnel_version,${groupDay} as news_day,a.term,a.variant_no,${groupOrigin}::text as origin,t.starts::text,t.ends::text,u.login as teacher from study_assignments a join study_groups g on g.id=a.group_id join users u on u.id=g.teacher_id join study_terms t on t.id=a.term where a.student_id=$1 order by t.starts desc`,
    [id],
  );
  return rows;
}
