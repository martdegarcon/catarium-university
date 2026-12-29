-- Catarium, public, PostgreSQL 17. Empty database only.

BEGIN;

SET LOCAL search_path = public;

CREATE SEQUENCE public.user_news_schedule_id_seq AS integer;

CREATE TABLE public.companies (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name text NOT NULL,
    name_ru text,
    name_en text,
    name_zh text,
    description text,
    description_ru text,
    description_en text,
    description_zh text,
    logo_url text,
    employee_count integer,
    average_salary numeric(12,2),
    founded_year integer,
    authorized_capital numeric(15,2),
    net_profit numeric(15,2),
    balance numeric(15,2),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.dataset_gender (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(63) NOT NULL,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.dataset_province (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(63) NOT NULL,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.dataset_university (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(511) NOT NULL,
    is_foreign boolean DEFAULT false,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.government (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    politician_uuid uuid NOT NULL,
    position_uuid uuid NOT NULL,
    is_active boolean DEFAULT true,
    reveal_day integer,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.government_position (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(127) NOT NULL,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.labor_market_news (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    language text NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    tags text[],
    category text,
    image_url text,
    published_at timestamp with time zone DEFAULT now(),
    reading_time text,
    author text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.ministry (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(255) NOT NULL,
    description text,
    numbers integer,
    is_active boolean DEFAULT true,
    reveal_day integer,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.ministry_member (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    politician_uuid uuid NOT NULL,
    ministry_uuid uuid NOT NULL,
    position_uuid uuid,
    is_active boolean DEFAULT true,
    reveal_day integer,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.ministry_position (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(127) NOT NULL,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.news (
    id integer NOT NULL,
    language text NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    tags text[] DEFAULT '{}'::text[],
    category text NOT NULL,
    image_url text,
    published_at date NOT NULL,
    reading_time text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    author text
);

CREATE TABLE public.password_reset_tokens (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    token text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.political_party (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(255) NOT NULL,
    description text,
    numbers integer,
    is_active boolean DEFAULT true,
    reveal_day integer,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.political_party_member (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    politician_uuid uuid NOT NULL,
    political_party_uuid uuid NOT NULL,
    position_uuid uuid,
    is_active boolean DEFAULT true,
    reveal_day integer,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.political_party_position (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(127) NOT NULL,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.politician (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(255) NOT NULL,
    source_name character varying(255),
    avatar_path character varying(255),
    birthday date,
    is_married boolean,
    children integer,
    military_service boolean,
    gender_uuid uuid,
    province_uuid uuid,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.politician_education (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    politician_uuid uuid NOT NULL,
    university_uuid uuid NOT NULL,
    sequence_number integer,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    education_level character varying(255)
);

CREATE TABLE public.user_group (
    uuid uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying(63) NOT NULL,
    start_date date,
    end_date date,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.user_news_schedule (
    id integer NOT NULL DEFAULT nextval('user_news_schedule_id_seq'::regclass),
    user_id uuid NOT NULL,
    news_id integer NOT NULL,
    language text NOT NULL,
    day_number integer NOT NULL,
    status text NOT NULL DEFAULT 'scheduled'::text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.user_news_start (
    user_id uuid NOT NULL,
    language text NOT NULL,
    start_date date NOT NULL,
    last_refresh timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    current_day integer DEFAULT 1
);

CREATE TABLE public.users (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    login text NOT NULL,
    email text,
    password_hash text NOT NULL,
    language text DEFAULT 'ru'::text,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.vacancies (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    company_id uuid NOT NULL,
    title text NOT NULL,
    title_ru text,
    title_en text,
    title_zh text,
    description text NOT NULL,
    description_ru text,
    description_en text,
    description_zh text,
    salary_min numeric(10,2),
    salary_max numeric(10,2),
    location text,
    location_ru text,
    location_en text,
    location_zh text,
    employment_type text,
    requirements text[],
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

ALTER SEQUENCE public.user_news_schedule_id_seq OWNED BY public.user_news_schedule.id;

ALTER TABLE public.users ADD CONSTRAINT users_pkey PRIMARY KEY (id);

ALTER TABLE public.users ADD CONSTRAINT users_login_key UNIQUE (login);

ALTER TABLE public.users ADD CONSTRAINT users_email_key UNIQUE (email);

ALTER TABLE public.password_reset_tokens ADD CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (id);

ALTER TABLE public.password_reset_tokens ADD CONSTRAINT password_reset_tokens_token_key UNIQUE (token);

ALTER TABLE public.password_reset_tokens ADD CONSTRAINT unique_active_token UNIQUE (user_id, token);

ALTER TABLE public.news ADD CONSTRAINT news_language_check CHECK ((language = ANY (ARRAY['ru'::text, 'en'::text, 'zh'::text])));

ALTER TABLE public.news ADD CONSTRAINT news_id_language_unique UNIQUE (id, language);

ALTER TABLE public.user_news_schedule ADD CONSTRAINT user_news_schedule_language_check CHECK ((language = ANY (ARRAY['ru'::text, 'en'::text, 'zh'::text])));

ALTER TABLE public.user_news_schedule ADD CONSTRAINT user_news_schedule_day_number_check CHECK (((day_number >= 1) AND (day_number <= 180)));

ALTER TABLE public.user_news_schedule ADD CONSTRAINT user_news_schedule_status_check CHECK ((status = ANY (ARRAY['hot'::text, 'archive'::text, 'scheduled'::text])));

ALTER TABLE public.user_news_schedule ADD CONSTRAINT user_news_schedule_pkey PRIMARY KEY (id);

ALTER TABLE public.user_news_schedule ADD CONSTRAINT user_news_schedule_unique UNIQUE (user_id, news_id, language, day_number);

ALTER TABLE public.user_news_start ADD CONSTRAINT user_news_start_language_check CHECK ((language = ANY (ARRAY['ru'::text, 'en'::text, 'zh'::text])));

ALTER TABLE public.user_news_start ADD CONSTRAINT user_news_start_pkey PRIMARY KEY (user_id, language);

ALTER TABLE public.user_news_start ADD CONSTRAINT user_news_start_current_day_check CHECK (((current_day >= 1) AND (current_day <= 180)));

ALTER TABLE public.companies ADD CONSTRAINT companies_pkey PRIMARY KEY (id);

ALTER TABLE public.vacancies ADD CONSTRAINT vacancies_pkey PRIMARY KEY (id);

ALTER TABLE public.labor_market_news ADD CONSTRAINT labor_market_news_language_check CHECK ((language = ANY (ARRAY['ru'::text, 'en'::text, 'zh'::text])));

ALTER TABLE public.labor_market_news ADD CONSTRAINT labor_market_news_pkey PRIMARY KEY (id);

ALTER TABLE public.dataset_gender ADD CONSTRAINT dataset_gender_pkey PRIMARY KEY (uuid);

ALTER TABLE public.dataset_province ADD CONSTRAINT dataset_province_pkey PRIMARY KEY (uuid);

ALTER TABLE public.dataset_university ADD CONSTRAINT dataset_university_pkey PRIMARY KEY (uuid);

ALTER TABLE public.politician ADD CONSTRAINT politician_pkey PRIMARY KEY (uuid);

ALTER TABLE public.political_party ADD CONSTRAINT political_party_pkey PRIMARY KEY (uuid);

ALTER TABLE public.political_party_position ADD CONSTRAINT political_party_position_pkey PRIMARY KEY (uuid);

ALTER TABLE public.political_party_member ADD CONSTRAINT political_party_member_pkey PRIMARY KEY (uuid);

ALTER TABLE public.ministry ADD CONSTRAINT ministry_pkey PRIMARY KEY (uuid);

ALTER TABLE public.ministry_position ADD CONSTRAINT ministry_position_pkey PRIMARY KEY (uuid);

ALTER TABLE public.ministry_member ADD CONSTRAINT ministry_member_pkey PRIMARY KEY (uuid);

ALTER TABLE public.government_position ADD CONSTRAINT government_position_pkey PRIMARY KEY (uuid);

ALTER TABLE public.government ADD CONSTRAINT government_pkey PRIMARY KEY (uuid);

ALTER TABLE public.politician_education ADD CONSTRAINT politician_education_pkey PRIMARY KEY (uuid);

ALTER TABLE public.user_group ADD CONSTRAINT user_group_pkey PRIMARY KEY (uuid);

ALTER TABLE public.password_reset_tokens ADD CONSTRAINT password_reset_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE public.user_news_schedule ADD CONSTRAINT user_news_schedule_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE public.vacancies ADD CONSTRAINT vacancies_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;

ALTER TABLE public.politician ADD CONSTRAINT politician_gender_uuid_fkey FOREIGN KEY (gender_uuid) REFERENCES dataset_gender(uuid) ON DELETE SET NULL;

ALTER TABLE public.politician ADD CONSTRAINT politician_province_uuid_fkey FOREIGN KEY (province_uuid) REFERENCES dataset_province(uuid) ON DELETE SET NULL;

ALTER TABLE public.political_party_member ADD CONSTRAINT political_party_member_politician_uuid_fkey FOREIGN KEY (politician_uuid) REFERENCES politician(uuid) ON DELETE CASCADE;

ALTER TABLE public.political_party_member ADD CONSTRAINT political_party_member_political_party_uuid_fkey FOREIGN KEY (political_party_uuid) REFERENCES political_party(uuid) ON DELETE CASCADE;

ALTER TABLE public.political_party_member ADD CONSTRAINT political_party_member_position_uuid_fkey FOREIGN KEY (position_uuid) REFERENCES political_party_position(uuid) ON DELETE SET NULL;

ALTER TABLE public.ministry_member ADD CONSTRAINT ministry_member_politician_uuid_fkey FOREIGN KEY (politician_uuid) REFERENCES politician(uuid) ON DELETE CASCADE;

ALTER TABLE public.ministry_member ADD CONSTRAINT ministry_member_ministry_uuid_fkey FOREIGN KEY (ministry_uuid) REFERENCES ministry(uuid) ON DELETE CASCADE;

ALTER TABLE public.ministry_member ADD CONSTRAINT ministry_member_position_uuid_fkey FOREIGN KEY (position_uuid) REFERENCES ministry_position(uuid) ON DELETE SET NULL;

ALTER TABLE public.government ADD CONSTRAINT government_politician_uuid_fkey FOREIGN KEY (politician_uuid) REFERENCES politician(uuid) ON DELETE CASCADE;

ALTER TABLE public.government ADD CONSTRAINT government_position_uuid_fkey FOREIGN KEY (position_uuid) REFERENCES government_position(uuid) ON DELETE CASCADE;

ALTER TABLE public.politician_education ADD CONSTRAINT politician_education_politician_uuid_fkey FOREIGN KEY (politician_uuid) REFERENCES politician(uuid) ON DELETE CASCADE;

ALTER TABLE public.politician_education ADD CONSTRAINT politician_education_university_uuid_fkey FOREIGN KEY (university_uuid) REFERENCES dataset_university(uuid) ON DELETE CASCADE;

CREATE INDEX idx_password_reset_tokens_token ON public.password_reset_tokens USING btree (token);

CREATE INDEX idx_password_reset_tokens_expires ON public.password_reset_tokens USING btree (expires_at);

CREATE INDEX idx_companies_name ON public.companies USING btree (name);

CREATE INDEX idx_vacancies_company_id ON public.vacancies USING btree (company_id);

CREATE INDEX idx_ministry_member_politician ON public.ministry_member USING btree (politician_uuid);

CREATE INDEX idx_ministry_member_ministry ON public.ministry_member USING btree (ministry_uuid);

CREATE INDEX idx_ministry_member_active ON public.ministry_member USING btree (is_active);

CREATE INDEX idx_labor_market_news_language ON public.labor_market_news USING btree (language);

CREATE INDEX idx_labor_market_news_published_at ON public.labor_market_news USING btree (published_at DESC);

CREATE INDEX idx_user_news_schedule_user_language ON public.user_news_schedule USING btree (user_id, language);

CREATE INDEX idx_user_news_schedule_day ON public.user_news_schedule USING btree (user_id, language, day_number);

CREATE INDEX idx_user_news_schedule_status ON public.user_news_schedule USING btree (user_id, language, status);

CREATE INDEX idx_user_news_start_user ON public.user_news_start USING btree (user_id);

CREATE INDEX idx_news_language ON public.news USING btree (language);

CREATE INDEX idx_news_published_at ON public.news USING btree (published_at DESC);

CREATE INDEX idx_news_category ON public.news USING btree (category);

CREATE INDEX idx_news_id ON public.news USING btree (id);

CREATE INDEX idx_news_author ON public.news USING btree (author);

CREATE INDEX idx_politician_gender_uuid ON public.politician USING btree (gender_uuid);

CREATE INDEX idx_politician_province_uuid ON public.politician USING btree (province_uuid);

CREATE INDEX idx_politician_name ON public.politician USING btree (name);

CREATE INDEX idx_political_party_member_politician ON public.political_party_member USING btree (politician_uuid);

CREATE INDEX idx_political_party_member_party ON public.political_party_member USING btree (political_party_uuid);

CREATE INDEX idx_political_party_member_active ON public.political_party_member USING btree (is_active);

CREATE INDEX idx_government_politician ON public.government USING btree (politician_uuid);

CREATE INDEX idx_government_position ON public.government USING btree (position_uuid);

CREATE INDEX idx_government_active ON public.government USING btree (is_active);

CREATE INDEX idx_politician_education_politician ON public.politician_education USING btree (politician_uuid);

CREATE INDEX idx_politician_education_university ON public.politician_education USING btree (university_uuid);

CREATE OR REPLACE FUNCTION public.delete_expired_tokens()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path = pg_catalog, public
AS $function$
BEGIN
 DELETE FROM password_reset_tokens 
 WHERE expires_at < NOW();
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = pg_catalog, public
AS $function$
BEGIN
 NEW.updated_at = NOW();
 RETURN NEW;
END;
$function$;

CREATE TRIGGER update_news_updated_at BEFORE UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_news_schedule_updated_at BEFORE UPDATE ON public.user_news_schedule FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

REVOKE ALL ON FUNCTION public.delete_expired_tokens() FROM PUBLIC;

COMMIT;
