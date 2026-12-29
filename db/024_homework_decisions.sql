-- A first submission has no attempt row yet. Lock the same pair for all transitions.
create table if not exists homework_attempt_locks (
  homework_id uuid not null,
  assignment_id uuid not null,
  group_id uuid not null,
  primary key(homework_id, assignment_id),
  foreign key(homework_id,group_id) references homework(id,group_id) on delete cascade,
  foreign key(assignment_id,group_id) references study_assignments(id,group_id) on delete cascade
);
grant select,insert,update on homework_attempt_locks to catarium_app;

-- One receipt per teacher decision. Comments stay only on the reviewed attempt.
create table if not exists homework_decisions (
  actor uuid not null references users,
  operation text not null check(operation in ('grade','return')),
  request_id uuid not null,
  command_hash text not null,
  homework_id uuid not null,
  assignment_id uuid not null,
  attempt integer not null,
  previous_revision integer not null,
  revision integer not null check(revision=previous_revision+1),
  recorded_at timestamptz not null,
  grade integer check(grade between 0 and 10),
  check((operation='grade')=(grade is not null)),
  primary key(actor,operation,request_id),
  unique(homework_id,assignment_id,attempt),
  foreign key(homework_id,assignment_id,attempt) references homework_attempts on delete cascade
);
grant select,insert on homework_decisions to catarium_app;

-- Read server time after the full upload and lock wait, not at BEGIN.
create or replace function public.homework_action_time() returns timestamptz
language sql volatile as 'select clock_timestamp()';
