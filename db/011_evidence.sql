alter table homework_attempts add column if not exists evidence jsonb not null default '[]'::jsonb check(jsonb_typeof(evidence)='array');
grant update(evidence) on homework_attempts to catarium_app;
