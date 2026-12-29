-- New catalogue rows only. No new privileges on user data, course editions or snapshots.
grant insert(uuid,name,source_name,source_row,avatar_path,birthday,is_married,children,military_service,gender_uuid,province_uuid,degree_field,property_types) on public.politician to catarium_app;
grant insert(uuid,name,is_foreign) on public.dataset_university to catarium_app;
grant insert(uuid,name) on public.dataset_province,public.political_party_position,public.ministry_position,public.government_position to catarium_app;
grant insert(uuid,university_uuid,sequence_number,education_level,politician_uuid) on public.politician_education to catarium_app;
grant insert(uuid,name,description,numbers,is_active,reveal_day) on public.political_party,public.ministry to catarium_app;
grant insert(uuid,politician_uuid,political_party_uuid,position_uuid,is_active,reveal_day) on public.political_party_member to catarium_app;
grant insert(uuid,politician_uuid,ministry_uuid,position_uuid,is_active,reveal_day) on public.ministry_member to catarium_app;
grant insert(uuid,politician_uuid,position_uuid,is_active,reveal_day) on public.government to catarium_app;
grant insert(party,agenda,agenda_en,agenda_zh) on campus.positions to catarium_app;
grant insert(id,name,name_ru,name_en,name_zh,description,description_ru,description_en,description_zh,employee_count,average_salary,founded_year,authorized_capital,net_profit,balance,logo_url) on public.companies,campus.companies to catarium_app;
grant insert(sector,region,thesis) on campus.companies to catarium_app;
grant insert(id,title,title_ru,title_en,title_zh,description,description_ru,description_en,description_zh,salary_min,salary_max,location,location_ru,location_en,location_zh,employment_type,requirements,company_id) on public.vacancies,campus.vacancies to catarium_app;
grant insert(opens,closes,requirements_en,requirements_zh) on campus.vacancies to catarium_app;
grant insert(id,language,title,content,tags,category,image_url,published_at,reading_time,author) on public.news,public.labor_market_news to catarium_app;
