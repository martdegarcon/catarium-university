-- Authored scenarios. Original campus.scenarios rows retain their composite keys and v1 rules.
create table if not exists scenario_template (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references users,
 current_revision integer not null check(current_revision>0)
);
create index if not exists scenario_owner on scenario_template(owner_id);
create table if not exists scenario_version (
 id uuid primary key default gen_random_uuid(),
 template_id uuid not null references scenario_template on delete cascade,
 revision integer not null check(revision>0),
 rules jsonb not null, translations jsonb not null,
 unique(template_id,revision)
);
create table if not exists scenario_run (
 id uuid primary key default gen_random_uuid(),
 version_id uuid not null references scenario_version,
 group_id uuid not null references study_groups on delete cascade,
 starts integer not null check(starts between 1 and 180),
 ends_exclusive integer not null check(ends_exclusive>starts and ends_exclusive<=181),
 input_revision text not null,
 actor_id uuid not null references users,
 request_id uuid not null,
 news jsonb not null,
 unique(actor_id,request_id)
);
create index if not exists scenario_group_period on scenario_run(group_id,starts,ends_exclusive);
create table if not exists scenario_command (
 actor_id uuid not null references users,
 operation text not null, request_id uuid not null, command_hash text not null,
 result jsonb not null, created_at timestamptz not null default now(),
 primary key(actor_id,operation,request_id)
);
grant select,insert on scenario_template,scenario_version,scenario_run,scenario_command to catarium_app;
grant update(current_revision) on scenario_template to catarium_app;
