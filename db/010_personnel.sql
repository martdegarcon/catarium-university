-- Existing groups retain a fixed cabinet. The application explicitly chooses
-- the schedule for each new group. No permission to modify it after creation.
alter table study_groups add column if not exists personnel_version smallint
  not null default 0 check (personnel_version in (0,1));
