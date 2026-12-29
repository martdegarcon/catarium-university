create table if not exists campus.coverage (
 event_id int not null,
 language text not null,
 desk smallint not null check(desk between 0 and 2),
 outlet text not null,
 author text not null,
 focus text not null,
 title text not null,
 content text not null,
 evidence text not null,
 question text not null,
 primary key(event_id,language,desk),
 unique(event_id,language,outlet),
 foreign key(event_id,language) references campus.news(id,language)
);
grant select on campus.coverage to catarium_app;
create or replace view campus.editions as
 select n.id,n.story,n.language,n.tags,n.category,n.image_url,n.reading_time,n.published_at,n.company_id,n.ministry_name,n.labor_id,n.labor_title,n.labor_content,
 n.author as labor_author,n.outlet as labor_outlet,
 a.title,a.content,a.author,a.outlet,a.evidence,a.question,
 (select json_agg(json_build_object('desk',b.desk,'outlet',b.outlet,'author',b.author,'focus',b.focus,'title',b.title,'content',b.content) order by b.desk)
 from campus.coverage b where b.event_id=n.id and b.language=n.language) as coverage
 from campus.news n join campus.coverage a on a.event_id=n.id and a.language=n.language and a.desk=0;
grant select on campus.editions to catarium_app;
