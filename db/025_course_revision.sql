-- A single published, administrator-managed root. A teacher stores only deltas.
create table if not exists course_revision (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid references users,
 parent_id uuid references course_revision,
 group_id uuid references study_groups on delete cascade,
 status text not null check(status in ('draft','checked','published')),
 revision integer not null default 1 check(revision>0),
 schema_version integer not null default 1 check(schema_version=1),
 effective_day integer check(effective_day between 1 and 180),
 check((owner_id is null and parent_id is null and group_id is null and status='published' and effective_day is null)
    or (owner_id is not null and parent_id is not null and group_id is not null and effective_day is not null)),
 unique(id,group_id,effective_day)
);
create unique index if not exists course_root on course_revision((true)) where parent_id is null;
create unique index if not exists course_pending on course_revision(group_id,owner_id) where status<>'published';
create table if not exists course_record (
 revision_id uuid not null references course_revision on delete cascade,
 kind text not null, stable_id text not null, payload jsonb not null check(jsonb_typeof(payload)='object'),
 primary key(revision_id,kind,stable_id)
);
create table if not exists course_binding (
 group_id uuid not null references study_groups on delete cascade,
 effective_day integer not null check(effective_day between 1 and 180),
 revision_id uuid not null unique,
 primary key(group_id,effective_day),
 foreign key(revision_id,group_id,effective_day) references course_revision(id,group_id,effective_day) on delete cascade
);
create table if not exists import_batch (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references users,
 base_revision uuid not null references course_revision, digest text not null,
 status text not null check(status in ('checked','published','cancelled')),
 expires_at timestamptz not null,
 revision_id uuid not null references course_revision on delete cascade
);
create or replace function protect_course_data() returns trigger language plpgsql as $$
begin
 if tg_table_name='course_revision' then
   if old.status='published' or (new.status='published' and old.status<>'checked')
     or (new.owner_id,new.group_id,new.parent_id) is distinct from (old.owner_id,old.group_id,old.parent_id)
     or new.revision<>old.revision+1 then raise exception 'invalid course version'; end if;
 elsif tg_table_name='course_binding' then
   if not exists(select from course_revision r join study_groups g on g.id=r.group_id
    where r.id=new.revision_id and r.status='published' and g.teacher_id=r.owner_id) then raise exception 'invalid course binding'; end if;
 else
   if tg_op='DELETE' and pg_trigger_depth()>1 then return old; end if;
   if not exists(select from pg_class where oid=tg_relid and relowner=current_user::regrole) then
     if not exists(select from course_revision where id=coalesce(new.revision_id,old.revision_id) and status='draft')
       or coalesce(new.kind,old.kind) not in ('News','Posts') then raise exception 'read only course record'; end if;
   end if;
   if tg_op='DELETE' then return old; end if;
 end if;
 return new;
end $$;
drop trigger if exists revision_state on course_revision;
create trigger revision_state before update on course_revision for each row execute function protect_course_data();
drop trigger if exists binding_state on course_binding;
create trigger binding_state before insert on course_binding for each row execute function protect_course_data();
drop trigger if exists record_state on course_record;
create trigger record_state before insert or delete on course_record for each row execute function protect_course_data();
grant select,insert on course_revision, course_record,course_binding,import_batch to catarium_app;
grant update(status,revision,effective_day) on course_revision to catarium_app;
grant delete on course_record to catarium_app;
grant update(status) on import_batch to catarium_app;
