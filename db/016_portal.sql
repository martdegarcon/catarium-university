ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK(role IN ('student','teacher','admin'));
CREATE TABLE IF NOT EXISTS portal_feedback (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 author uuid NOT NULL REFERENCES users(id),
 body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 4000),
 created_at timestamptz NOT NULL DEFAULT now(),
 answer text, answered_by uuid REFERENCES users(id), answered_at timestamptz
);
CREATE INDEX IF NOT EXISTS feedback_author ON portal_feedback(author,created_at);
GRANT SELECT,INSERT(author,body),UPDATE(answer,answered_by,answered_at) ON portal_feedback TO catarium_app;

-- Supplemental observations never change semester snapshots or assignment keys.
CREATE TABLE IF NOT EXISTS campus.production (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company_id uuid NOT NULL REFERENCES campus.companies(id),
 day int NOT NULL CHECK(day BETWEEN 1 AND 180),
 product text NOT NULL CHECK(length(trim(product)) BETWEEN 1 AND 180),
 quantity numeric(18,3) CHECK(quantity>=0),
 unit text, resource text, funding numeric(18,2) CHECK(funding>=0),
 partner_id uuid REFERENCES campus.companies(id), relation text,
 author uuid REFERENCES users(id),
 CHECK(partner_id IS DISTINCT FROM company_id),
 CHECK((partner_id IS NULL)=(relation IS NULL)),
 CHECK((quantity IS NULL)=(unit IS NULL))
);
GRANT SELECT,INSERT,UPDATE ON campus.production TO catarium_app;

CREATE OR REPLACE FUNCTION public.portal_access(actor_id uuid, operation text, subject_id uuid, username text, mail text, encoded text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS (SELECT FROM public.users u WHERE u.id=actor_id AND u.role='admin' AND NOT u.blocked) THEN
   RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
 END IF;
 IF operation='teacher' THEN
   INSERT INTO public.users(login,email,role,password_hash) VALUES(username,lower(mail),'teacher',encoded) RETURNING id INTO subject_id;
 ELSIF operation IN ('block','unblock') THEN
   UPDATE public.users SET blocked=(operation='block') WHERE id=subject_id AND id<>actor_id AND role<>'admin';
   IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
   DELETE FROM public.password_reset_tokens WHERE user_id=subject_id;
 ELSE RAISE EXCEPTION 'bad operation';
 END IF;
 INSERT INTO public.access_log(actor,subject,action) VALUES(actor_id::text,subject_id,operation);
END $$;
REVOKE ALL ON FUNCTION public.portal_access(uuid,text,uuid,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.portal_access(uuid,text,uuid,text,text,text) TO catarium_app;

-- Modelled opening month. Quantities and financing are teaching examples.
WITH model(company,product,quantity,unit,resource,funding,partner,relation) AS (VALUES
('АВЕНТА','Добыча нефти',48500,'т','Шельфовая нефть',1950000,'РИУТРАНС','Перевозка нефти'),
('РУВЕР','Обслуживание информационных систем',118,'систем','Серверные мощности',590000,'ТЕЛАНТО','Аренда каналов связи'),
('ТЕФОС','Улов рыбы',920,'т','Промысловые участки',625000,'СЕЯХОЛОД','Хранение улова'),
('КАТСТРОЙ','Строительство зданий',12600,'м²','Строительные материалы',1840000,'КАТКЕРАМИКА','Закупка облицовочной плитки'),
('ГАРСОН','Выдача кредитов',860,'договоров','Привлечённый капитал',5300000,'КАТСТРОЙ','Кредитование строительства'),
('РИУТРАНС','Перевалка грузов',79000,'т','Портовые терминалы',1280000,'МАЯК ИТУГУМА','Навигационное обеспечение'),
('РИУФАРМ','Выпуск лекарств',176000,'упаковок','Фармацевтическое сырьё',1100000,'ИТУЛАБ','Лабораторный контроль'),
('ТЕЛАНТО','Подключение абонентов',3100,'подключений','Оптоволокно',450000,'РУВЕР','Разработка приложения оператора'),
('ТУРИУМ','Размещение туристов',18600,'ночёвок','Гостиничный фонд',238000,'РИУАЭРО','Бронирование авиабилетов'),
('СЕЯ','Орошение участков',3420,'га','Поливная вода',196000,'ГИЦЕМ','Орошение полей'),
('МАЯК ИТУГУМА','Проводка судов',640,'проводок','Навигационное оборудование',172000,'АРХИПЕЛАГ','Обслуживание паромных маршрутов'),
('РИУТЕКС','Выпуск ткани',88500,'м','Пряжа',368000,'РИУТРАНС','Доставка сырья'),
('КАТВЕТЕР','Выработка энергии',12700,'МВт·ч','Ветер',830000,'ИТУВОДА','Электроснабжение насосных станций'),
('ГИЦЕМ','Отгрузка риса',1210,'т','Рисовые поля',419000,'СЕЯ','Закупка услуг орошения'),
('КАТЛИСТ','Выпуск печатной продукции',38000,'экземпляров','Бумага',87000,'КАТКАДР','Печать афиш'),
('РИУКЛИНИК','Амбулаторный приём',12400,'посещений','Кабинеты и оборудование',620000,'РИУФАРМ','Закупка лекарств'),
('АРХИПЕЛАГ','Паромные перевозки',24800,'пассажиров','Паромный флот',498000,'АВЕНТА','Закупка топлива'),
('ИТУВОДА','Очистка воды',182000,'м³','Морская вода',730000,'КАТВЕТЕР','Закупка электроэнергии'),
('РИУСОЛЬ','Выпуск соли',960,'т','Рассол',124000,'ТЕФОС','Поставка соли для переработки рыбы'),
('КАТКАДР','Съёмка фильмов',340,'минут','Съёмочные павильоны',166000,'КАТЛИСТ','Заказ афиш'),
('СЕЯХОЛОД','Хранение продукции',1930,'т','Холодильные склады',337000,'ТЕФОС','Приём рыбы на хранение'),
('ВЕСТЬ','Радиовещание',720,'ч','Эфирные мощности',139000,'ТЕЛАНТО','Передача сигнала'),
('ИТУЛАБ','Лабораторные исследования',18700,'анализов','Реагенты',283000,'РИУКЛИНИК','Исследования для клиники'),
('КАТКЕРАМИКА','Выпуск плитки',23200,'м²','Глина',248000,'КАТСТРОЙ','Поставка плитки'),
('РИУАЭРО','Авиаперевозки',35400,'пассажиров','Самолёты',1800000,'АВЕНТА','Закупка авиатоплива'))
INSERT INTO campus.production(id,company_id,day,product,quantity,unit,resource,funding,partner_id,relation)
SELECT md5('opening:'||c.id::text)::uuid,c.id,1,m.product,m.quantity,m.unit,m.resource,m.funding,p.id,m.relation
FROM model m JOIN campus.companies c ON c.name_ru=m.company JOIN campus.companies p ON p.name_ru=m.partner
ON CONFLICT(id) DO NOTHING;
