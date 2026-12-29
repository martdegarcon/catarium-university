-- Add a reference entry or a separate component of the result of a scheduled project.
grant insert(uuid,name) on public.dataset_gender to catarium_app;
create table if not exists campus.effect_entries (
 record_id uuid primary key,
 story integer not null references campus.effects(story),
 profit_delta integer not null, pay_delta integer not null,
 reason text not null, reason_en text not null, reason_zh text not null,
 unique(story,reason)
);
grant select,insert,update(profit_delta,pay_delta,reason,reason_en,reason_zh)
 on campus.effect_entries to catarium_app;

-- Preserve one result per story and locale, including for readers of archived assignments.
create or replace view campus.results as
with deltas as (
 select story, sum(pay_delta) pay, sum(profit_delta) profit,
 string_agg(reason, E'\n' order by record_id) ru,
 string_agg(reason_en, E'\n' order by record_id) en,
 string_agg(reason_zh, E'\n' order by record_id) zh
 from campus.effect_entries group by story
)
select n.id as day,n.company_id,n.ministry_name,n.language,n.story,
 split_part(n.labor_title,' · ',2) as project,
 case n.language when 'en' then concat_ws(E'\n',e.reason_en,d.en)
 when 'zh' then concat_ws(E'\n',e.reason_zh,d.zh)
 else concat_ws(E'\n',e.reason,d.ru) end as reason,
 (e.pay_delta+coalesce(d.pay,0))::int as pay_delta,
 (e.profit_delta+coalesce(d.profit,0))::int as profit_delta,
 (row_number() over(partition by n.ministry_name,n.language order by n.id))::int as rotation
 from campus.news n join campus.effects e using(story)
 left join deltas d using(story) where n.id=e.story*4;
