-- Common editorial content only. No writes to enrollments, users, snapshots or releases.
create table if not exists campus.catalog_config (
  name text primary key check(name in ('editorial','delivery')),
  body jsonb not null check(jsonb_typeof(body)='object')
);
create table if not exists campus.catalog_asset (
  sha text primary key check(sha ~ '^[0-9a-f]{64}$'),
  image bytea not null check(octet_length(image) between 1 and 5242880),
  author uuid not null references public.users,
  created_at timestamptz not null default now()
);
create table if not exists campus.catalog_log (
  id uuid primary key default gen_random_uuid(),
  actor uuid not null references public.users,
  at timestamptz not null default now(),
  scope text not null, changes jsonb not null
);
grant select,insert on campus.catalog_asset,campus.catalog_log to catarium_app;
grant select,insert,update(body) on campus.catalog_config to catarium_app;
grant update(name,source_name,avatar_path,birthday,is_married,children,military_service,gender_uuid,province_uuid,degree_field,property_types) on public.politician to catarium_app;
grant update(name,is_foreign) on public.dataset_university to catarium_app;
grant update(name) on public.dataset_province,public.political_party_position,public.ministry_position,public.government_position to catarium_app;
grant update(university_uuid,sequence_number,education_level,politician_uuid) on public.politician_education to catarium_app;
grant update(name,description,numbers,is_active,reveal_day) on public.political_party,public.ministry to catarium_app;
grant update(political_party_uuid,position_uuid,is_active,reveal_day) on public.political_party_member to catarium_app;
grant update(politician_uuid,ministry_uuid,position_uuid,is_active,reveal_day) on public.ministry_member to catarium_app;
grant update(politician_uuid,position_uuid,is_active,reveal_day) on public.government to catarium_app;
grant update(name,name_ru,name_en,name_zh,description,description_ru,description_en,description_zh,employee_count,average_salary,founded_year,authorized_capital,net_profit,balance,logo_url) on public.companies,campus.companies to catarium_app;
grant update(sector,region,thesis) on campus.companies to catarium_app;
grant update(title,title_ru,title_en,title_zh,description,description_ru,description_en,description_zh,salary_min,salary_max,location,location_ru,location_en,location_zh,employment_type,requirements,company_id) on public.vacancies,campus.vacancies to catarium_app;
grant update(opens,closes,requirements_en,requirements_zh) on campus.vacancies to catarium_app;
grant update(title,content,tags,category,image_url,published_at,reading_time,author) on public.news,public.labor_market_news,campus.news to catarium_app;
grant update(outlet,labor_title,labor_content) on campus.news to catarium_app;
grant update(outlet,author,focus,title,content,evidence,question) on campus.coverage to catarium_app;
grant update(profit_delta,pay_delta,reason,reason_en,reason_zh) on campus.effects to catarium_app;
grant update(agenda,agenda_en,agenda_zh) on campus.positions to catarium_app;
grant update(ru,en,zh) on campus.debate to catarium_app;
