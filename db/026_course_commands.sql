-- The receipt and the transition commit together. No material or report text in the log.
create table if not exists course_command (
 actor uuid not null references users, request_id uuid not null,
 operation text not null, digest text not null,
 revision_id uuid not null references course_revision on delete cascade,
 previous_revision integer not null, revision integer not null,
 result text not null, recorded_at timestamptz not null default now(),
 primary key(actor,request_id)
);
grant select,insert on course_command to catarium_app;
