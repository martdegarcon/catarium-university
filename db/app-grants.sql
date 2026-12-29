-- Выполнять владельцем базы после создания роли catarium_app.
GRANT USAGE ON SCHEMA public TO catarium_app;
GRANT SELECT ON dataset_gender, dataset_province, dataset_university, government_position, ministry_position, political_party_position, politician, politician_education, political_party, political_party_member, ministry, ministry_member, government, companies, vacancies, labor_market_news, news TO catarium_app;
GRANT SELECT, INSERT(login,email,password_hash,language), UPDATE(password_hash,language) ON users TO catarium_app;
GRANT SELECT, INSERT, DELETE ON password_reset_tokens TO catarium_app;
GRANT SELECT, INSERT, UPDATE ON user_news_start, user_news_schedule TO catarium_app;
GRANT USAGE ON SEQUENCE user_news_schedule_id_seq TO catarium_app;
