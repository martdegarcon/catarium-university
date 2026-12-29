-- Existing releases keep a NULL revision. Never manufacture a past snapshot.
create table if not exists template_version (
 template_id text not null, revision text not null,
 mode text not null check(mode in ('fields','single_pdf')),
 conditions jsonb not null, rules jsonb not null, min_day int not null check(min_day between 1 and 180),
 personnel_version int not null, primary key(template_id,revision)
);
alter table homework_release add column if not exists template_id text,
 add column if not exists revision text;
do $$ begin
 if not exists(select from pg_constraint where conname='release_template_fk' and conrelid='homework_release'::regclass) then
 alter table homework_release add constraint release_template_fk foreign key(template_id,revision)
 references template_version match full;
 end if;
end $$;
-- A source is a content-addressed set of rows. The rows retain their native IDs, dates and languages.
create table if not exists release_source (
 source_type text not null, source_id text not null, revision text not null,
 day int not null check(day between 1 and 180), languages text[] not null,
 checksum text not null check(length(checksum)=64), content jsonb not null,
 primary key(source_type,checksum)
);
create table if not exists release_input (
 homework_id uuid not null references homework_release on delete cascade,
 source_type text not null, checksum text not null,
 primary key(homework_id,source_type),
 foreign key(source_type,checksum) references release_source
);
alter table release_variant add column if not exists signature text, add column if not exists input_version text;
alter table review_key add column if not exists localized jsonb, add column if not exists calculation jsonb;
create table if not exists release_gap (
 homework_id uuid not null, assignment_id uuid not null, group_id uuid not null,
 started timestamptz not null default now(), restored timestamptz,
 primary key(homework_id,assignment_id),
 foreign key(homework_id,group_id) references homework_release(homework_id,group_id) on delete cascade,
 foreign key(assignment_id,group_id) references study_assignments(id,group_id)
);
grant select,insert on template_version,release_source,release_input,release_gap to catarium_app;
grant update(restored) on release_gap to catarium_app;
