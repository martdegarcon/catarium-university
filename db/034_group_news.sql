-- One version per publication. Older homework snapshots continue to use their own feed.
create table if not exists group_news_edition (
 group_id uuid not null references study_groups on delete cascade,
 revision integer not null check (revision between 1 and 249999),
 teacher_id uuid not null references users,
 published_at timestamptz not null default now(),
 plan jsonb check (jsonb_typeof(plan)='object'),
 primary key(group_id, revision)
);
grant select,insert on group_news_edition to catarium_app;
