-- A receipt lives for the lifetime of the attempt. A newer draft may replace
-- its file, so the returned file ID is historical, not a download capability.
create table if not exists homework_uploads (
 actor uuid not null references users,
 operation text not null check(operation in ('save','submit')),
 request_id uuid not null,
 command_hash text not null,
 homework_id uuid not null,
 assignment_id uuid not null,
 attempt integer not null,
 revision integer not null,
 file_id uuid not null,
 recorded_at timestamptz not null default now(),
 primary key(actor,operation,request_id),
 unique(homework_id,assignment_id,attempt,revision),
 foreign key(homework_id,assignment_id,attempt)
   references homework_attempts on delete cascade
);
grant select,insert on homework_uploads to catarium_app;
