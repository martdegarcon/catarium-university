-- Versioned imports are teacher work, never a release or a student dataset.
create table if not exists course_import (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references users,
 course_id uuid not null references study_groups on delete cascade,
 parent_id uuid references course_import,
 base_revision uuid not null references course_revision,
 revision integer not null check(revision>0),
 section text not null,
 changes jsonb not null,
 target_groups uuid[] not null,
 effective_day integer not null check(effective_day between 1 and 180),
 request_id uuid not null,
 command_hash text not null,
 id_map jsonb not null,
 created_at timestamptz not null default now(),
 unique(owner_id,course_id,revision),unique(owner_id,request_id)
);
grant select,insert on course_import to catarium_app;
