create table if not exists campus.controls (
 group_id uuid references study_groups on delete cascade,
 day integer check(day between 1 and 180),
 note text not null default '' check(length(note)<=1200),
 hold boolean not null default false,
 poll text not null default 'off' check(poll in ('off','open','closed') and (day%4=0 or poll='off')),
 revision integer not null default 1,
 primary key(group_id,day)
);
create table if not exists campus.votes (
 group_id uuid not null,day integer not null,assignment_id uuid references study_assignments on delete cascade,
 choice integer not null check(choice in (1,2)),
 primary key(group_id,day,assignment_id),
 foreign key(group_id,day) references campus.controls on delete cascade
);
grant select,insert,update on campus.controls,campus.votes to catarium_app;
