-- Run inside db/world.mjs in the same transaction as the data import.
alter table study_groups add column if not exists news_day integer not null default 1 check(news_day between 1 and 180);
grant update(news_day) on study_groups to catarium_app;
create schema if not exists campus;
create table if not exists campus.companies (
 like public.companies including defaults, primary key(id),
 sector text not null, region text not null, thesis boolean not null
);
create table if not exists campus.vacancies (
 like public.vacancies including defaults, primary key(id),
 foreign key(company_id) references campus.companies(id),
 opens integer not null, closes integer not null, requirements_en text[], requirements_zh text[],
 check(opens<=closes and salary_min<=salary_max)
);
create table if not exists campus.news (
 like public.news including defaults, primary key(id,language),
 company_id uuid not null references campus.companies,
 ministry_name text not null, story integer not null, outlet text not null,
 labor_id uuid not null, labor_title text not null, labor_content text not null,
 unique(labor_id,language), check(id between 1 and 180)
);
grant usage on schema campus to catarium_app;
grant select on campus.news,campus.companies,campus.vacancies to catarium_app;
