-- Existing slot and plan-key constraints are in 003 and 012.
-- One immutable release receipt is both the audit record and the replay result.
create table if not exists homework_release (
 homework_id uuid primary key,
 group_id uuid not null,
 actor uuid not null references users,
 origin text not null check (origin in ('manual','plan')),
 request_id uuid not null,
 command_hash text not null,
 template_version text not null,
 day integer not null check(day between 1 and 180),
 issued_at timestamptz not null,
 due_at timestamptz not null,
 versions jsonb not null,
 recipients integer not null check(recipients>0),
 unique(actor,origin,request_id),
 unique(homework_id,group_id),
 foreign key(homework_id,group_id) references homework(id,group_id) on delete cascade
);
create table if not exists release_variant (
 homework_id uuid not null,
 assignment_id uuid not null,
 group_id uuid not null,
 variant_no integer not null,
 changes jsonb not null,
 primary key(homework_id,assignment_id),
 foreign key(homework_id,group_id) references homework_release(homework_id,group_id) on delete cascade,
 foreign key(assignment_id,group_id) references study_assignments(id,group_id)
);
create table if not exists review_key (
 homework_id uuid not null,
 assignment_id uuid not null,
 payload jsonb not null,
 primary key(homework_id,assignment_id),
 foreign key(homework_id,assignment_id) references release_variant on delete cascade
);
grant select,insert on homework_release,release_variant,review_key to catarium_app;
