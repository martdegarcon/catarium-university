-- The original run and its signed interval are immutable. A replacement shortens only the effective interval.
alter table scenario_template add column if not exists builtin boolean not null default false;
create unique index if not exists scenario_builtin on scenario_template(owner_id) where builtin;
create table if not exists scenario_replacement (
 previous_id uuid primary key references scenario_run on delete cascade,
 next_id uuid unique not null references scenario_run on delete cascade,
 effective_day integer not null check(effective_day between 2 and 180),
 check(previous_id<>next_id)
);
create table if not exists scenario_member_news (
 run_id uuid references scenario_run on delete cascade,
 assignment_id uuid references study_assignments on delete cascade,
 variant integer not null, articles jsonb not null,
 primary key(run_id,assignment_id)
);
create or replace view scenario_period as
select r.id,r.group_id,r.actor_id,r.version_id,r.starts,coalesce(e.effective_day,r.ends_exclusive) as ends,
 v.template_id,v.revision,v.rules,v.translations,t.builtin,r.news,e.next_id
from scenario_run r join scenario_version v on v.id=r.version_id join scenario_template t on t.id=v.template_id
left join scenario_replacement e on e.previous_id=r.id;

-- Keep the previous primary key (group_id,scenario,starts), including for repeated migration.
insert into scenario_template(owner_id,current_revision,builtin)
 select distinct g.teacher_id,1,true from campus.scenarios s join study_groups g on g.id=s.group_id
 on conflict do nothing;
insert into scenario_version(template_id,revision,rules,translations)
 select id,1,'{"name":"Экономический кризис","duration":7,"companyIds":"all","employment":["regular"],"hide":{"mode":"fixed"},"payDeltaPct":-5}'::jsonb,'[]'::jsonb
 from scenario_template where builtin on conflict do nothing;
insert into scenario_run(version_id,group_id,starts,ends_exclusive,input_revision,actor_id,request_id,news)
 select v.id,s.group_id,s.starts,s.ends,'economic_crisis/v1',g.teacher_id,gen_random_uuid(),'{}'::jsonb
 from campus.scenarios s join study_groups g on g.id=s.group_id
 join scenario_template t on t.owner_id=g.teacher_id and t.builtin
 join scenario_version v on v.template_id=t.id and v.revision=1
 where not exists(select 1 from scenario_period p where p.builtin and p.group_id=s.group_id and p.starts=s.starts);
create or replace view scenario_crises as
 select group_id,'economic_crisis'::text as scenario,starts,ends from scenario_period where builtin
 union all select group_id,scenario,starts,ends from campus.scenarios s where not exists
 (select 1 from scenario_period p where p.builtin and p.group_id=s.group_id and p.starts=s.starts);
grant select on scenario_period,scenario_crises to catarium_app;
grant select,insert on scenario_replacement,scenario_member_news to catarium_app;
revoke insert on campus.scenarios from catarium_app;
