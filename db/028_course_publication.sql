-- A validation never writes to the course. No upload bytes are retained.
create table if not exists course_packet (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references users,
 source_group uuid not null references study_groups on delete cascade,
 request_id uuid not null, command_hash text not null,
 digest text not null, payload jsonb,
 status text not null default 'checked' check(status in ('checked','published','cancelled','expired')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '30 minutes'),
 unique(owner_id,request_id)
);
create index if not exists packet_expiry on course_packet(expires_at) where status='checked';
create table if not exists course_delivery(
 revision_id uuid primary key references course_revision on delete cascade,
 packet_id uuid not null references course_packet,
 document jsonb not null
);
create table if not exists course_packet_action(
 owner_id uuid not null references users,
 request_id uuid not null,
 action text not null check(action in ('publish','cancel')),
 packet_id uuid not null references course_packet on delete cascade,
 command_hash text not null,
 result jsonb not null,
 created_at timestamptz not null default now(),
 primary key(owner_id,request_id)
);
grant select,insert on course_packet,course_delivery,course_packet_action to catarium_app;
grant update(status,payload) on course_packet to catarium_app;
