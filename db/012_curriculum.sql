create table if not exists course_plans (
 group_id uuid primary key references study_groups on delete cascade,
 phase text not null check (phase in ('draft','active','paused')),
 revision integer not null,
 steps jsonb not null check(jsonb_typeof(steps)='array')
);
create table if not exists course_plan_events (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references course_plans on delete cascade,
 actor uuid not null references users,
 happened timestamptz not null default clock_timestamp(),
 day integer not null, message text not null
);
create index if not exists course_plan_events_group on course_plan_events(group_id,happened desc);
alter table homework add column if not exists plan_key uuid,
 add column if not exists optional boolean not null default false,
 add column if not exists prerequisite uuid,
 add column if not exists min_grade integer check(min_grade between 0 and 10);
create unique index if not exists homework_plan_key on homework(group_id,plan_key) where plan_key is not null;
do $$ begin
 if not exists(select from pg_constraint where conrelid='homework'::regclass and conname='course_prerequisite') then
 alter table homework add constraint course_prerequisite foreign key(prerequisite,group_id) references homework(id,group_id);
 end if;
end $$;
-- Access is derived for each enrolment, including students joining after publication.
create or replace view course_locks as
select h.group_id,h.id as work,a.id as assignment from homework h
join study_assignments a on a.group_id=h.group_id
where h.min_grade is not null and not exists(
 select 1 from homework_attempts r where r.homework_id=h.prerequisite and r.assignment_id=a.id and r.state='graded' and r.grade>=h.min_grade
);
grant select,insert on course_plans,course_plan_events to catarium_app;
grant update(phase,revision,steps) on course_plans to catarium_app;
grant select on course_locks to catarium_app;
