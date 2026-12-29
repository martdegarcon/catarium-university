-- The first course edition uses semester-v7 for all source dates.
-- Existing changes, assignments and the shared term snapshot stay intact.
alter table study_groups add column if not exists course_version smallint
  not null default 1 check (course_version > 0);
