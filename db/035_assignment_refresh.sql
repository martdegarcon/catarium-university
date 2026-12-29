-- Keep release receipts intact. Editions are shared by all matching variants.
create table if not exists homework_data_edition (
 homework_id uuid not null references homework_release on delete cascade,
 version text not null,
 manifest jsonb not null,
 primary key(homework_id,version)
);
alter table homework_release add column if not exists current_input text;
grant select,insert on homework_data_edition to catarium_app;
grant update(current_input,template_id,revision) on homework_release to catarium_app;
grant update(changes,signature,input_version) on release_variant to catarium_app;
grant update(payload,localized,calculation) on review_key to catarium_app;
grant update(snapshot) on study_terms to catarium_app;
grant update(changes,signature) on study_assignments to catarium_app;

alter table homework_attempts add column if not exists data_version text;
update homework_attempts a set data_version=v.input_version
from release_variant v where (v.homework_id,v.assignment_id)=(a.homework_id,a.assignment_id)
and a.state='draft' and a.data_version is null and v.input_version is not null;
grant update(data_version) on homework_attempts to catarium_app;
