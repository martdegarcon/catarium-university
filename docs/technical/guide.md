# Катариум. Руководство разработчика

## Как проходит запрос
<!-- Система | proxy.ts · app/[lang]/(dashboard)/layout.tsx · lib/server/db.ts -->

Катариум моделирует страну на протяжении учебного семестра. Преподаватель управляет группой и выдаёт работы. Студент собирает сведения из разных разделов портала. Сервер воспроизводит его вариант на выбранный день.

<!-- diagram:network -->

### Два входа в приложение

Для страниц `proxy.ts` выбирает язык и проверяет сеанс. Например, запрос к `/ru/study` без действующего сеанса ведёт на `/ru/login`. Серверный layout кабинета загружает учебный контекст и показывает вариант и дату.

Обработчики `app/api/**/route.ts` проходят мимо этого proxy. Каждый закрытый маршрут сам проверяет сеанс и доступ к объекту. Часть читающих маршрутов использует `endpoint()` из `lib/server/api.ts`. Запись работы, проверка файла и обмен курсом имеют собственные обработчики.

### Где выполняется SQL

`db()` создаёт один пул pg на процесс Node.js. Предел равен 8 соединениям, ожидание соединения ограничено 5 с, выполнение SQL по умолчанию ограничено 15 с. Для нескольких процессов считайте суммарное число соединений.

`transaction(work)` берёт один клиент, выполняет BEGIN, затем COMMIT или ROLLBACK и освобождает клиент. Внутри операции передавайте этот клиент дальше. Новый вызов `db().query()` может попасть на другое соединение.

### Когда повторяется транзакция

При ошибках PostgreSQL 40001 и 40P01 функция `releaseTransaction()` выполняет до двух повторов после первой попытки. Повторяется вся транзакция. Не отправляйте из такого блока письма и другие внешние запросы.

## Первый запуск из исходников
<!-- Система | package.json · pnpm-lock.yaml · .env.example · deploy/production.env.example -->

Для запуска нужны Node.js 24, pnpm {{pnpm}} и PostgreSQL 17. В package.json закреплены Next.js {{next}} и React {{react}}. Выполняйте команды из корня репозитория.

### 1. Установить зависимости и проверить код

```sh
node --version
pnpm --version
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec tsc --noEmit
pnpm lint
pnpm exec jiti scripts/check-gradebook.ts
```

### 2. Настроить локальное окружение

Создайте `.env.local` по образцу `.env.example`, сохранив существующие локальные настройки. Для чистой установки подготовьте БД по следующей странице. Передавайте параметры установщика отдельно от окружения Next.js.

| Параметр | Что задать |
| --- | --- |
| NEXTAUTH_URL | Точный адрес сайта. Для локального запуска подойдёт http://localhost:3000. Используйте один и тот же хост при входе и отправке форм. |
| NEXTAUTH_SECRET | Собственный секрет для каждого окружения. Получить новое значение можно командой `openssl rand -hex 32`. |
| DATABASE_URL | URL базы для роли catarium_app. Укажите порт именно своего экземпляра PostgreSQL. |
| SMTP_HOST, SMTP_FROM | Почтовый сервер и отправитель. По умолчанию SMTP_PORT равен 587. Для 465 используется TLS с начала соединения. |
| SMTP_USER, SMTP_PASSWORD | Если задан пользователь, требуется и пароль. Для локальной разработки укажите SMTP-сервер с перехватом писем. |
| STUDENT_EMAIL_DOMAINS | Разделённые запятыми домены. Пустой список снимает локальный фильтр. Проверка production требует список. |

### 3. Открыть приложение

Запустите `pnpm dev` и откройте `/ru/login`. Без сеанса запрос к `/api/homework/file` должен вернуть 401. Для проверки production-сборки остановите dev-сервер в этой копии, выполните `pnpm build`, затем `pnpm start`.

## Установка PostgreSQL
<!-- Система | deploy/bootstrap.mjs · db/catarium/install.mjs · db/world.mjs · db/course-seed.mjs -->

Запускайте bootstrap на пустой базе. Установка идёт в несколько транзакций. После сбоя устраните причину и начните с чистой базы. На действующей базе применяйте миграции отдельно.

### 1. Создать роль и базу в psql от имени администратора

```sql
CREATE ROLE catarium_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
\password catarium_app
CREATE DATABASE catarium;
\connect catarium
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
```

### 2. Загрузить схему и учебные данные

Задайте `SEED_DATABASE_URL` владельца БД с правом создать catarium_operator. Установщик проверит права catarium_app и отсутствие public.users.

```sh
node deploy/bootstrap.mjs
node db/catarium/install.mjs verify
unset SEED_DATABASE_URL
```

| Порядок | Действие установщика |
| --- | --- |
| 001 и app-grants | Создаёт public, выдаёт права, загружает состав страны из db/catarium. |
| 002, 003, 004, 005 | Добавляет семестры, работы, конструктор и доступ. Импортирует deploy/teaching.json.gz без пользователей. |
| С 006 по 012 | db/world.mjs создаёт campus, выпуски, события и план. 007 выполняет db/media.mjs. |
| С 015 по 024 | Файлы, портал, сценарии, регистрация, ссылки групп, выдача, срезы и решения. |
| 025, затем seedCourse | После создания таблиц курса записывает корневую редакцию из db/course-pilot.json. |
| С 026 по 028 | Создаёт журнал редактора, версии импорта и таблицы публикации пакетов. |
| 029 | db/029_scenario_templates.sql создаёт шаблоны, версии, запуски и журнал команд. |
| 030 | db/030_catalog.sql создаёт настройки, изображения и журнал. UPDATE по столбцам. |
| 031 | db/031_scenario_periods.sql переносит кризисы в scenario_run, добавляет периоды, замены и персональные новости. |
| 032 | db/032_catalog_add.sql выдаёт INSERT по столбцам общего каталога. |
| 033 | db/033_catalog_extensions.sql разрешает INSERT в dataset_gender, создаёт campus.effect_entries и меняет campus.results. |
| 034 | db/034_group_news.sql создаёт group_news_edition для ленты группы. |
| 035 | db/035_assignment_refresh.sql хранит версии материалов задания по студентам и версию сохранённого черновика. |

В db/world.mjs пропущены 013 и 014. В базе 361 политик, 25 компаний и 26 записей исходной редакции.

## Доступ и учётные записи
<!-- Система | app/api/account/route.ts · lib/server/auth.ts · lib/server/access.ts · deploy/access.mjs -->

Роль пользователя хранится в `users.role`. Учётная запись PostgreSQL определяет права серверного процесса. Администратор портала и оператор БД выполняют разные операции.

| Кто | Что разрешено и где проходит проверка |
| --- | --- |
| student | Читает свой вариант, прикрепляет файл к своей попытке. При выдаче файла проверяются student_id и отсутствие course_locks для этой пары. |
| teacher | Создаёт группу, готовит курс, выдаёт и проверяет работы. Обработчики сопоставляют teacher_id группы с ID из сеанса. Видит файлы сданных попыток. |
| admin | Управляет пользователями, производством и обращениями через /api/portal, общим каталогом через /api/admin/catalog. Запрос учебного файла вернёт 404. |
| catarium_app | Роль процесса Next.js для обычных запросов. preflight проверяет, что у неё нет членства в catarium_operator и права изменять users.role. |
| catarium_operator | Роль для обслуживающих команд. deploy/access.mjs выполняет SET LOCAL ROLE внутри транзакции через OPERATOR_DATABASE_URL. |

### Первый администратор и преподаватель

В сеансе оператора задайте `OPERATOR_DATABASE_URL` и внешний адрес `NEXTAUTH_URL`. Для каждой учётной записи укажите отдельные логин и почту. В логине допускаются от 2 до 20 латинских букв, цифр и знаков подчёркивания.

```sh
node deploy/access.mjs admin "$ADMIN_LOGIN" "$ADMIN_EMAIL"
node deploy/access.mjs teacher "$TEACHER_LOGIN" "$TEACHER_EMAIL"
node deploy/access.mjs status "$TEACHER_LOGIN"
unset OPERATOR_DATABASE_URL
```

Команды admin и teacher выводят по одной ссылке на установку пароля. Каждая действует 30 минут. Передайте её владельцу по закрытому каналу. Для повторной выдачи используйте `node deploy/access.mjs reset "$LOGIN"` в сеансе оператора. Прежняя ссылка перестанет работать.

Преподаватель создаёт группу. Студент открывает приглашение по `study_groups.invite_code`. Действие requestCode высылает шестизначный код на 10 минут. При register сервер проверяет код, создаёт пользователя и зачисляет его в одной транзакции.

### Проверка сеанса

NextAuth использует Credentials и bcryptjs. Для JWT задан maxAge 24 часа. При декодировании `validSession()` сверяет ID, session_version, роль и отсутствие блокировки в БД. После смены пароля старый сеанс перестаёт проходить эту проверку.

## Администрирование и обращения
<!-- Система | app/api/portal/route.ts · components/features/portal.tsx · db/016_portal.sql · lib/server/access.ts -->

Страница /[lang]/admin открывает вкладки «Пользователи», «Данные экономики», «Обращения» и «Обмен данными». Первые три используют `/api/portal`. Книги и изображения обслуживает `/api/admin/catalog`.

### Ответы и права

GET требует сеанс. Студент и преподаватель получают в feedback только свои обращения с ответами. Администратор получает все обращения и массивы users, companies и production. Ответы помечены Cache-Control со значением private, no-store.

POST принимает application/json. Без сеанса вернётся 401, при другом типе содержимого 415, при ошибке схемы 400. Операцию определяет action. Успешная запись возвращает 200 и `{"ok":true}`.

| action | Входные данные и эффект |
| --- | --- |
| message | Студент или преподаватель передаёт body от 1 до 4000 символов. Для пользователя допускается 20 обращений за 10 минут. При превышении лимита ответ 429. |
| answer | Администратор передаёт id обращения и answer от 1 до 4000 символов. UPDATE разрешён только при answer IS NULL. Повтор или неизвестный id дают 409. |
| teacher | Логин login от 2 до 20 символов из латинских букв, цифр и подчёркивания. Нужен email до 254 символов. При нарушении уникальности ответ 409. |
| block, unblock | Нужен id пользователя. Операция над собой или другим администратором вернёт 403. Сервер удаляет ссылки сброса пароля, триггер invalidate_sessions меняет session_version. |
| production | Без id добавляет строку в campus.production. С id меняет запись, неизвестный id даёт 404. Задайте company_id, day от 1 до 180 и product. Передавайте парами quantity и unit, partner_id и relation. Контрагент должен отличаться от компании. |

### Два способа создать преподавателя

Обработчик формы передаёт в portal_access() хеш случайного пароля. Функция фиксирует действие в access_log. Письмо при создании через форму не отправляется. Преподаватель запрашивает ссылку через «Забыли пароль?». Команда deploy/access.mjs teacher сразу выдаёт ссылку оператору.

> При action=forgot в /api/account одинаковый ответ возможен для неизвестного логина, заблокированной записи и исчерпанного лимита. Проверьте состояние пользователя и почту. Ссылка действует 30 минут. Новый запрос с отправкой письма заменяет старую ссылку.

## Интерфейс и кэш запросов
<!-- Система | app/[lang]/layout.tsx · app/[lang]/dashboard-layout.tsx · hooks/use-profile.ts · stores/language-store.ts -->

Сначала найдите страницу в app/[lang]. Папки (auth) и (dashboard) группируют страницы и не входят в URL. Импорт с префиксом `@/` идёт от корня проекта. Строгий режим TypeScript включён в tsconfig.json.

| Задача | Где смотреть |
| --- | --- |
| Общая оболочка | app/layout.tsx подключает ReactQueryProvider и ThemeProvider. В app/globals.css определены цвета, шрифты и базовые стили. |
| Язык страницы | app/[lang]/layout.tsx получает словарь через getDictionary и передаёт его в DictionaryProvider. В app/[lang]/dictionaries лежат ru.json, en.json и zh.json. Тип задаёт types/dictionary.ts. |
| Навигация | Внутри dashboard-layout.tsx работают SessionProvider и SidebarProvider. Пункты меню по ролям задаёт components/features/sidebar/app-sidebar.tsx. |
| Новый элемент формы | В components/ui лежат базовые элементы. В components/features находятся формы и панели предметных разделов. Для локальных подписей проверьте также тексты в самом компоненте. |

### Настройки и профиль

«Личный кабинет» студента ведёт на `/[lang]/homework`. Форма профиля и аватар находятся в `/[lang]/settings`. Хук useProfile() запрашивает /api/profile с ключом из profile и ID пользователя. Профиль считается свежим 60 секунд. После сохранения ProfileForm сразу запрашивает его заново.

Настройки отправляют язык и смену пароля на /api/settings. Выбранный язык хранится также в Zustand под ключом language-storage. При проверке локализации сопоставляйте язык в пути, словарь и параметр locale в запросе к API.

При переходе в карточку компании из /news/social параметр post задаёт исходную публикацию. Из ленты SocialFeed передаёт также feed=1. PublicationReturn возвращает к якорю в ленте или к полному тексту по ?post=<id>, если переход был из отдельной публикации.

### Если экран показывает старые данные

В `news/model/useNews.ts` хук useNews() запрашивает /api/news/current-day каждые 30 секунд. Для /api/news/initial с archiveLimit=12000 заданы staleTime: Infinity и ключ `["news", locale, "released", currentDay, groupDay, revision, publication]`. Публикация новой ленты меняет ключ даже в тот же день.

При смене студента `homework/page.tsx` вызывает abort() для предыдущего запроса. Перед обновлением карточки компонент сравнивает work и assignment из ответа с текущим выбором. Запоздалый ответ с другой парой идентификаторов отбрасывается.

## Связи учебных данных
<!-- Данные | db/002_study.sql · db/003_homework.sql · db/015_homework_files.sql · db/020_homework_release.sql -->

Карточку студента определяет пара идентификаторов. В API `work` обозначает задание для группы, а `assignment` обозначает зачисление студента. Они встречаются в одной попытке. По одному work нельзя выбрать студента для проверки.

<!-- diagram:entities -->

### Какие ключи передавать

| Сущность | Ключ и ограничение |
| --- | --- |
| study_terms | id семестра, даты starts и ends, общий snapshot. Один снимок для всех групп этого семестра. |
| study_groups | id группы, teacher_id, term. Одинаковые имена допустимы у разных преподавателей. |
| study_assignments | id зачисления, student_id, group_id и term. В одном семестре у студента одна группа. variant_no относится к семестру. |
| homework | id работы, group_id, template, spec, due_at. Одна публикация создаёт общую работу для получателей группы. |
| homework_attempts | Ключ из homework_id, assignment_id и attempt. Поле revision меняется при записи в существующую попытку. |
| homework_files | id вложения для скачивания. Содержимое хранится в content в PostgreSQL и связано с конкретной попыткой. |

### Где лежат материалы

Схема `campus` содержит выпуски, события, вакансии, производство и настройки групп. Таблицы выдачи, версий и сдачи находятся в public. При восстановлении нужны обе схемы. Для выдачи группы читайте campus.news и campus.vacancies с учётом доступного дня.

## Вариант и учебный день
<!-- Данные | lib/server/study.ts · lib/server/variants.mjs · lib/server/semester-variant.ts · lib/server/variant-limits.mjs · lib/course-calendar.ts -->

Функция `enroll()` блокирует группу и синхронизирует выдачу вариантов в семестре. При повторном зачислении в ту же группу она возвращает прежний номер. Попытка вступить в другую группу того же семестра даёт 409.

### Как воспроизвести состав страны

```ts
const semester = semesterVariant(
  term.snapshot, enrollment, group.personnel_version, group.course_version
)
const { country, history, variant } = semester.at(day)
```

Пусть N равно числу анкет в study_terms.snapshot.people. Генератор требует N ≥ 361. Число изменённых анкет лежит в пределах от ceil(N / 100) до floor(N / 20). При N = 361 это 4–18, при N = 400 это 4–20. Поле signature содержит JSON-массив [married, parents, children]. Генератор исключает совпадение всей тройки с базой и уже выданными вариантами семестра. Значения отдельных показателей могут совпасть.

В enrollment передайте `changes`, `signature` и `variant_no`. semesterVariant() применяет changes один раз к снимку. at(day) восстанавливает кадровый состав на выбранный день.

Для `course_version = 1` функция courseRules() возвращает generator=7, speakers=2, market=2, press=1 и quote=1. Дни вне 1–180 и неизвестные версии вызывают ошибку. Допуск для контролируемых целых до применения сценариев равен `floor(base / 20)`.

### Как сервер получает дату

`GET /api/study` возвращает origin и ends в groups[] у преподавателя и в assignments[] у студента. Обе даты передаются в формате YYYY-MM-DD. В assignments[] поле starts означает начало семестра. Первый день группы задаёт origin. Номер открытого дня хранится в news_day. Его дату вычисляйте через courseDate(origin, news_day).

| Значение | Правило |
| --- | --- |
| today | Календарная дата PostgreSQL в Europe/Moscow. |
| groupOrigin | Более поздняя из двух дат, начало семестра или дата создания группы по Москве. Граница ends задаёт конец семестра. |
| groupDay | Счёт от origin включительно до меньшей из today и конца семестра. Верхние границы задают 180 и ближайшая пауза на уровне news_day или выше. Нижняя граница равна news_day. |
| courseDate(start, d) | К началу прибавляется d минус один календарный день. Форматирование в UTC защищает дату от сдвига в браузере. |
| courseDay(start, date) | Для YYYY-MM-DD берёт разность дат в сутках плюс 1. При неверном формате date или нецелой разности возвращает 0. Границы проверяет вызывающий код. |

> studyContext() устанавливает calendarStart для архива по saved.origin. При CATARIUM_MEDIA_PREVIEW=1 для дней 1–10 используется дата начала группы. Если у зачисления есть release_variant для country-01, media-01 или labor-01, эта дата сохраняется с дня 10 и при выключенном флаге.

## Портал и источники
<!-- Данные | app/api/news/lib/schedule.ts · lib/server/catalog-articles.ts · lib/server/press.ts · lib/server/crisis.ts -->

Лента запрашивает studyContext(userId, true, "media"). Режим view задаёт сервер. По умолчанию он равен "course". Для сохранённой работы границу чтения задаёт saved.day.

| Страница после /[lang] | Источники и точки входа |
| --- | --- |
| /politics, /universities | politics.ts, politics-snapshot.ts и personnel.ts восстанавливают состав на день. В /api/consequences?scope=journal поле additions содержит Debates и Bills с доступным участником. |
| /news, /news/social | press.ts, bulletins.ts и media-posts.ts готовят выпуски и публикации. В базовой ленте по пять материалов в день на каждом из трёх языков. |
| /labor-market | market.ts, labor.ts и crisis.ts используют данные компаний, сроки вакансий и условия группы. Сверяйте ID объявления, день открытия и срок действия. |
| /labor-market/aventa | aventa.ts добавляет открытые Documents и строки DocumentValues и Rates по номеру документа. Дополнительные ставки не меняют quoteV1(). |
| /economy | economy.ts и campus.production. Учитывайте день доступности записи и месяц, за который указаны объём и финансирование. |

### Дополнительные статьи

extraArticles() выбирает открытые News с id от 1 000 000 и LaborNews с UUID из course.rendered. Press уточняет атрибуты статьи. Каждая строка Events даёт две публикации на своём языке. Coverage с desk=0 задаёт основную версию. В world.ts только преподаватель получает editorialSources с версиями редакций для общей статьи.

В schedule.ts поле currentDay ограничивает ленту курса. Выпуск за `groupDay ?? currentDay` получает is_hot=true и не входит в totalArchive. В карточке article() поле day_number задаёт день публикации.

Сервер объединяет статьи до slice(). offset, limit и loadedArchive считают статьи. Для limit и archiveLimit значение по умолчанию 10, максимум 12000. studentData() учитывает выбранную ленту в news и coverage. Материалы labor_market_news независимы.

### Управление событиями

`POST /api/events` принимает configure, vote и economic_crisis. Настройка группы хранится в campus.controls. Сервер сверяет revision при изменении паузы, опроса или заметки. Голоса привязаны к зачислениям в campus.votes.

Ответ /api/news/current-day содержит currentDay, необязательный groupDay, revision и publication. В revision входят начавшиеся кризисы и сценарии. В publication приходит номер активной публикации Excel или 0. Правка общего каталога эти счётчики не меняет.

В активные дни availableInCrisis() скрывает заранее выбранные постоянные объявления. Для остальных постоянных вакансий crisisPay() умножает каждую границу оплаты на 0,95 и применяет Math.round. Контракты с employment_type равным contract сохраняют условия. Функция pressFor() заменяет одну фоновую новость дня. В блоге сохраняются условия на дату публикации.

### Граница студенческой выдачи

Для выгрузки по заданию используйте `GET /api/homework/export?work=<UUID>`. Сервер проверяет зачисление и блокировку работы. Студент получает исходные строки для самостоятельного анализа. Ключи review_key, закрытые факты и вычисленные ответы доступны только преподавателю своей группы.

## Прогноз и запуск кризиса
<!-- Данные | app/api/scenarios/preview/route.ts · lib/server/crisis-preview.ts · app/api/events/route.ts -->

Встроенный economic_crisis действует семь учебных дней. Сервер рассчитывает эффект для группы, в days возвращает сравнение по выбранному зачислению. startDay задаёт текущий или будущий день.

Путь `/[lang]/study?group=<UUID>&events=crisis` открывает события своей группы. `GET /api/events?group=<UUID>` возвращает news_day и last. Последний день равен минимуму из 180 и числа дней от origin до конца семестра включительно.

### Прогноз без записи

`GET /api/scenarios/preview` принимает UUID группы groupId, UUID зачисления assignmentId, целое startDay от 1 до 180 и locale из ru, en, zh. По умолчанию используется ru. Расчёт идёт в транзакции `REPEATABLE READ, READ ONLY`. Без сеанса сервер возвращает 401, при другой роли 403, для чужой группы или зачисления 404.

| Поле ответа | Как использовать |
| --- | --- |
| starts, endsExclusive | Номер первого дня кризиса и первого дня после него. Для старта в день 10 вернутся 10 и 17. firstDate и lastDate содержат даты начала и последнего дня действия. |
| days[] | На каждую дату доступны day, date, active, вакансии before и after, а также news с текстами до и после замены. В первый день после кризиса, если он доступен, before и after совпадают, news равен null. |
| canStart, paused | При нехватке дней до конца семестра прогноз может вернуться с canStart=false. Остановка календаря сохраняет текущий день, но разрешает запуск. |
| affectedWorks | Идентификаторы, даты и названия работ выбранного участника с сохранёнными источниками. Запуск сохраняет эти срезы. |

### Подтверждение встроенного кризиса

Для `POST /api/events` укажите Content-Type application/json. Сервер сравнивает Origin с источником запроса или NEXTAUTH_URL. В примере p содержит ответ прогноза.

```js
const body = { action: "economic_crisis", group: p.groupId, day: p.starts,
  assignmentId: p.assignmentId, locale: p.locale, previewId: p.previewId,
  inputRevision: p.inputRevision, requestId: crypto.randomUUID() }
```

startScenario() блокирует группу и повторяет расчёт. При совпадении прогноза и canStart=true сервер записывает запуск в scenario_run с UUID встроенной версии. Ответ 200 содержит ok, id, versionId, starts и endsExclusive. Для чтения кризисов используйте scenario_crises.

При 409 STALE покажите новый прогноз из preview или запросите его повторно. При 422 TERM проверьте termEnd и предел 180 дней. Для диагностики сохраняйте code, path и requestId.

> Если last − news_day + 1 составляет 1–6 дней, в открытой группе со студентами без активного встроенного кризиса ScenarioPanel предлагает короткую копию. Режим short отправляет action=copy с sourceVersionId=economic_crisis и переводами на выбранный срок. Для неё используйте POST /api/scenarios/preview и POST /api/scenarios/runs.

## Шаблоны сценариев
<!-- Данные | lib/server/scenario-templates.ts · lib/server/scenario-rules.ts · db/029_scenario_templates.sql -->

Шаблон принадлежит преподавателю. При сохранении сервер создаёт версию с правилами и переводами. При запуске группа получает конкретную версию. Последующие изменения шаблона не затрагивают уже запущенные сценарии.

### Получить библиотеку

`GET /api/scenarios/templates?groupId=<UUID>` возвращает текущий день day, последний день last, версии владельца versions, встроенный кризис original, компании companies и доступные переменные selectable. Требуются роль teacher и собственная открытая группа. Для POST сервер проверяет источник запроса через sameOrigin().

### Создать версию

Передайте JSON в `POST /api/scenarios/templates`. В примере groupId содержит UUID группы. Правило на три дня повышает обе границы оплаты постоянных вакансий на 10% и оставляет новостную ленту без изменений.

```js
const body = {
  action: "create", groupId, requestId: crypto.randomUUID(), revision: 0,
  rules: {
    name: "Оплата", duration: 3, companyIds: "all",
    employment: ["regular"], hide: { mode: "none" }, payDeltaPct: 10
  },
  translations: []
}
```

| action | Как задать версию |
| --- | --- |
| create | revision равна 0. Сервер запишет новый scenario_template и первую строку scenario_version. |
| copy | revision равна 0. Передайте sourceVersionId текущей версии или строку economic_crisis. Как и при создании, отправьте полный набор rules и translations. |
| edit | Передайте templateId и текущую revision. Сервер блокирует шаблон, увеличивает current_revision и записывает следующую версию. При 409 STALE перечитайте библиотеку. |

### Ограничения полей

В rules укажите name длиной 1–160 символов, целый duration от 1 до 180, companyIds со значением "all" или непустым списком UUID. В employment допустимы regular и project. Элементы обоих списков должны быть уникальны.

Оставьте translations пустым или передайте по одному объекту на каждый день. В ключах ru, en и zh нужны title и body длиной 1–32 000 символов. Обычный текст сохраняется дословно. Переменные за день должны совпадать во всех переводах. Используйте ключи из selectable, например `{{role:company}}`. Для вакансии доступны salary_min, salary_max, title и closing в виде `{{fact:<id>.closing}}`.

> Ответ 201 содержит templateId, versionId, revision и requestId. Для прогноза используйте versionId. После правки прежняя версия остаётся в базе, но запрос прогноза по её ID вернёт 404 MISSING.

## Расчёт и запуск сценария
<!-- Данные | lib/server/scenario-preview.ts · lib/server/scenario-runtime.ts · lib/server/scenario-http.ts -->

В `POST /api/scenarios/preview` передайте JSON с UUID текущей версии шаблона или строкой economic_crisis в versionId. Для встроенного кризиса также доступны GET прогноза и подтверждение через /api/events.

### Что проверяет прогноз

```js
const input = { groupId, versionId, assignmentId, startDay, locale: "ru" }
```

groupId и assignmentId содержат UUID группы и зачисления. startDay не может быть раньше текущего дня группы. Проверка идёт для всех участников в транзакции REPEATABLE READ, READ ONLY. Ответ содержит days выбранного участника, его variant, affectedWorks, paused и границы периода. Для старта в день 10 со сроком 3 дня в days попадут дни 10–12. Поле endsExclusive равно 13.

| Поле в days[] | Правило расчёта |
| --- | --- |
| before, after | Активные вакансии варианта до и после действия правил. Отбор по компании и типу занятости предшествует сортировке по байтам ID внутри компании. |
| requested, hidden | Режим count скрывает первые count записей, percent округляет долю вниз. При семи вакансиях и 30% скроются две. Режим none сохраняет все, fixed доступен при наследовании встроенного правила для всех компаний и постоянных вакансий. |
| payChanged | Число оставшихся вакансий с изменением оплаты. payDeltaPct от −99 до 100, percent от 0 до 100. До двух знаков после запятой. Обе границы округляются до целых KAT. Нулевая ставка даёт 422 PAY. |
| news | При наличии переводов заменяется одна фоновая статья. Занятая позиция даёт 422 SLOT. Ссылка на скрытую вакансию или недоступную в этот день переменную даёт 422 REF. |

### Подтверждение для группы

При p.canStart=true отправьте в `POST /api/scenarios/runs` исходные поля и значения previewId и inputRevision из прогноза p. Для короткой формы оставьте в input только groupId и versionId. Остальные параметры сервер извлечёт из inputRevision.

```js
const run = { ...input, requestId: crypto.randomUUID(),
  previewId: p.previewId, inputRevision: p.inputRevision }
```

Сервер блокирует группу и шаблон, повторяет расчёт и записывает в scenario_run версию, период и тексты для вариантов. При 409 STALE обновите прогноз, при 409 BUSY проверьте пересечение. Код 422 EMPTY означает отсутствие изменений во всей группе. Закрытая группа даёт 409 TERM, выход за границу семестра даёт 422 TERM.

> При успехе вернутся 201, id запуска, versionId и границы периода. Для записи версии и запуска scenario_command хранит результат по actor_id, operation и request_id. Точный повтор вернёт 200, другое тело с тем же ключом даст 409 STALE.

## Периоды и замена сценариев
<!-- Данные | db/031_scenario_periods.sql · lib/server/scenario-periods.ts · lib/server/scenario-preview.ts -->

В библиотеке `GET /api/scenarios/templates?groupId=<UUID>` поле runs содержит действующие и будущие запуски. origin задаёт дату первого учебного дня, day и last задают границы выбора. Интервал в scenario_period включает starts и заканчивается перед ends.

### Совместимость в одной группе

| Проверка | Результат |
| --- | --- |
| Даты | Периоды [10, 13) и [13, 16) не пересекаются. Для совпадающих дней checkPeriod() проверяет новость и рынок. |
| Новости | В день можно заменить одну фоновую статью. Если её уже меняет другой сценарий, прогноз вернёт 422 SLOT, подтверждение при возникшем конфликте вернёт 409 SLOT. Проверьте также правки News в материалах курса. |
| Вакансии | sameMarket() даёт конфликт при совпадении компании и типа вакансий, если оба правила меняют рынок. Ответ 409 BUSY. Для одной компании допустимо отдельно менять постоянные и проектные предложения. |

### Замена с будущего дня

Для запуска с replaceable=true выберите другую версию. Передайте id заменяемого запуска в replaceRunId при запросе прогноза. День замены должен быть позже текущего и раньше конца действия старой версии. При подтверждении сохраните параметры прогноза.

```js
const input = { groupId, assignmentId, versionId, locale: "ru",
  startDay: 13, replaceRunId: active.id }
```

Например, в день 11 для периода [10, 17) можно назначить замену с дня 13. Транзакция добавит новый scenario_run и связь в scenario_replacement с effective_day=13. Исходная запись сохранит ends_exclusive=17. В представлении scenario_period её ends станет равен 13.

### Публикация и зачисление

При публикации материалов guardPublication() пересчитывает затронутые периоды до и после записи. Изменение зависимостей сценария вызывает 409 CONFLICT по полю scenario. Транзакция откатывается.

При позднем зачислении enrollScenarios() вычисляет новости по сохранённым версиям для нового варианта. Тексты попадают в scenario_member_news. Функция readRuns() добавляет их к новостям соответствующего запуска.

## Каталог и учебный план
<!-- Работы | lib/curriculum.ts · lib/server/homework-catalog.ts · lib/server/curriculum.ts · lib/server/course-calendar.ts -->

catalogue() возвращает для выдачи и плана системные задания и шаблоны преподавателя. issuedSpec() исключает из условия definition, systemCheck, facts и archiveError.

PublishMode принимает bank, new и copy. Только при copy Builder получает шаблон. Возврат закрывает форму без сохранения. После записи Publish перечитывает банк, выбирает id и через bankVersion обновляет ключ AssignmentBank.

В tasks.ts шаблон property-v2 содержит 10 полей. Для property-v1 функция systemCheck() берёт legacyProperty с 12 полями в порядке выданной версии.

### Вводные задачи

В lib/server/intro.ts поле spec.intro связывает задание с функцией compute. Последние три показателя относятся ко всему реестру варианта.

| Номера | Последовательность |
| --- | --- |
| 1 и 2 | Два высших образования. Сначала партии, затем ведомства. |
| 3 и 4 | Возраст среди людей со вторым высшим. Сначала выбранная партия, затем МИД. |
| 5 и 6 | Два зарубежных образования. Сначала ведомства, затем партии. |
| 7, 8 и 9 | Брак и дети у членов партий, затем члены партий из Катарии, затем служба сотрудников ведомств из Риума. |

### Шаблоны с одним PDF

При `CATARIUM_MEDIA_PREVIEW=1` доступны три шаблона с submissionMode=single_pdf и issueDay=10. suggestedDue задаёт срок по умолчанию. Сервер сверяет дату с календарём группы.

| Шаблон | Дни источников | Модуль проверки |
| --- | --- | --- |
| country-01 | 10 | country-task.ts |
| media-01 | с 1 по 4 | media-task.ts |
| labor-01 | с 1 по 4 | labor-task.ts |

eligibility() сверяет шаблон, архив и кадровую версию. Выдача с max(worldDay, lastDay).

checkPlan() сверяет courseDate(group.origin ?? group.start, day) с group.end для day от 1 до 180. Срок due внутри семестра, при заданном origin не раньше выдачи. after указывает на предыдущий шаг. min=null требует его выдачи, 0 означает любую оценку, 1–10 задают порог.

### Когда срабатывает расписание

В Node.js при заданной DATABASE_URL вне сборки instrumentation.ts вызывает startCalendar(). Таймер процесса запускает проверку сразу и раз в минуту.

calendarPass() отбирает активные планы текущего семестра с незавершёнными шагами и действующим преподавателем. runPlan() работает в транзакции для каждой группы. Проверьте course_plans, course_plan_events и course_locks.

## Выдача работы группе
<!-- Работы | app/[lang]/(dashboard)/homework/assignment-bank.tsx · app/api/homework/preview/route.ts · lib/server/release-http.ts · lib/server/homework-release.ts -->

AssignmentBank читает bank из `GET /api/homework`. Поиск по заголовку и формату ограничен вкладкой. «По темам» ставит записи с source первыми, «По реестру» группирует по intro.

Для intro=3 нужны id и templateVersion шаблона выбранной партии. Смена группы, шаблона или переход в Builder сбрасывает предпросмотр. Оба POST требуют сеанс преподавателя и совпадающий Origin.

### 1. Получить предпросмотр

```http
POST /api/homework/preview?locale=ru
Content-Type: application/json

{
  "group": "<UUID группы>",
  "template": "media-01",
  "templateVersion": "<значение из bank>",
  "due": "<YYYY-MM-DD>",
  "note": ""
}
```

Дата due лежит в семестре, не раньше сегодняшней даты по Москве. Поле assignment выбирает пример. Список members и счётчик recipients охватывают всю группу. Условие приходит в student, данные проверки в review.

В answer-guide.tsx компонент TaskGuide показывает spec.prompt. Для country-01, media-01 и labor-01 при locale=ru, submissionMode=single_pdf и !spec.draft он показывает шаги и сворачивает текст в «Полное условие».

### 2. Подтвердить ту же выдачу

Отправьте на `POST /api/homework` поля group, template, templateVersion, due и note с прежними значениями. Добавьте `action: "publish"`, новый requestId в формате UUID и полученный previewId. Поле assignment в публикацию не входит.

| Ответ | Действие клиента |
| --- | --- |
| 201 | Сохранить work, recipients, dueAt и version. Работа и срезы для получателей записаны одной транзакцией. |
| 200 при повторе | При обрыве связи повторить исходное тело с прежним requestId. Сервер вернёт запись уже выполненной выдачи. |
| 409 STALE_PREVIEW | Перечитать группу и заново показать получателей. Состав, версия или исходные данные изменились. |
| 409 REQUEST_REUSED | Параметры команды отличаются от сохранённых. Новому действию нужен новый requestId. |
| 409 MISSING_SOURCES | Проверить поле missingSources, требуемый день и доступные публикации. Исправить причину до следующей выдачи. |

Ключ повтора в homework_release включает actor, origin и request_id. Для ручной выдачи origin равен manual, для плана используется plan. Ошибки содержат code, path и requestId.

## Версия материалов работы
<!-- Работы | db/020_homework_release.sql · db/023_release_snapshot.sql · lib/server/release-data.ts -->

Для проверки откройте версию конкретного студента. До первой сдачи публикация новых источников обновляет данные и ключ. После первой сдачи та же версия используется при проверке и возврате на доработку.

<!-- diagram:snapshot -->

### Как сервер собирает срез

`capture()` читает материалы до последнего дня задания, включая действующую редакцию, компании, публикации, объявления, производство и сценарии группы. Встроенные кризисы попадают в scenarios, запуски собственных шаблонов в authored. Для архива authoredRuns() берёт сохранённые правила и тексты. Если ключ отсутствует, список пуст. При расчёте контрольных сумм ключи объектов сортируются, порядок элементов массива сохраняется.

`loadSources()` сверяет манифест с исходным release_input или новой homework_data_edition и записями release_source и пересчитывает суммы. `savedInputs()` проверяет версию персонального входа. При повреждении среза возникает MissingEdition. Экспорт такой работы возвращает 409.

### Чтение без среза

Если нет представления scenario_crises, функция crises() читает campus.scenarios. Без scenario_period функция readRuns() возвращает пустой список. Если NEXT_RUNTIME не задан, readingCourse() проверяет доступность course_revision для группы. В транзакции только для чтения при отсутствии этой таблицы вернётся baseCourse. Для запуска службы и новой выдачи нужны оба представления из 031.

### Как открыть архив

Студент отправляет форму на `POST /api/homework/edition` с work, lang и day. Сервер проверяет принадлежность работы и доступность дня. Cookie catarium_work хранит выбор работы, дня и пользователя. Для выхода передайте work, lang и exit=1. Ответ по умолчанию 303, с заголовком X-Homework-Edition равным 1 сервер возвращает 204.

### Позднее зачисление

`completeAssignment()` достраивает данные по сохранённым источникам. При недоступности источника сервер отмечает интервал в release_gap. Открытие списка работ повторяет восстановление. Ведомость учитывает паузу при расчёте долга.

## Загрузка одного PDF
<!-- Работы | lib/server/homework-files.ts · app/api/homework/route.ts · app/api/homework/file/route.ts -->

Для работы с режимом `single_pdf` используйте multipart/form-data. Поле payload содержит JSON-строку. Поле file содержит один непустой PDF. Ниже пример первой сдачи без предварительного черновика. Значения work и assignment берутся из текущей карточки.

```ts
const form = new FormData()
form.set("payload", JSON.stringify({
  action: "submit", work, assignment,
  attempt: 0, revision: 0, requestId: crypto.randomUUID(),
  keepFiles: [], answers: [], evidence: [], method: "", analysis: ""
}))
form.set("file", pdf)
const response = await fetch("/api/homework?locale=ru", {
  method: "POST", headers: { "X-Homework-Upload": "1" }, body: form
})
```

### Ограничения обработчика

| Условие | Что проверяет сервер |
| --- | --- |
| Весь запрос | Origin, заголовок X-Homework-Upload и числовой Content-Length до 21 МиБ. Прочитанная длина должна совпасть с заявленной. Границы multipart формирует браузер. |
| Вложение | До 20 МиБ включительно, расширение .pdf и первые пять байтов %PDF-. В имени до 220 символов, без разделителей пути и управляющих символов. |
| Черновик | Для сохранения используйте save. Для отправки сохранённого файла передайте его ID в keepFiles без поля file. При замене передайте новый файл и пустой keepFiles. |
| После возврата | Передайте текущие attempt и revision, приложите новый PDF. Сервер создаёт следующую попытку и сохраняет предыдущую. |

### Повтор и чтение

При сетевом сбое повторите тот же payload с исходным requestId и теми же байтами файла. Хеш команды включает имя файла. Изменённая команда с прежним ключом получает 409. Таблица homework_uploads хранит результат операции.

Скачивание идёт через `GET /api/homework/file?id=<UUID>`. После замены черновика прежний fileId может устареть. Получите новый список вложений. Ответ с файлом имеет Content-Disposition attachment и Cache-Control private, no-store.

## Проверка и ведомость
<!-- Работы | lib/server/homework-decisions.ts · lib/server/homework-card.ts · lib/gradebook.ts -->

До первой попытки кабинет показывает missing или locked. Эти два состояния вычисляются при чтении. В homework_attempts записываются четыре состояния. Сдать работу можно сразу, минуя сохранение черновика.

<!-- diagram:states -->

### Решение преподавателя

`GET /api/homework?work=<UUID>&assignment=<UUID>` открывает проверку по паре идентификаторов. Решение передайте в JSON на POST /api/homework.

В AnswerKey подпись берётся из result.labels или spec.fields. Для полей flag функция answerText() отображает 0 и 1 как «Нет» и «Да». Для остальных AnswerKey использует display[i] либо форматирует expected[i].

| Команда | Поля и переход |
| --- | --- |
| return | Передайте work, assignment, attempt, revision, requestId и непустой comment. Исключите grade. Следующая сдача получит новый номер попытки. |
| grade | Передайте те же идентификаторы и целый grade от 0 до 10. Комментарий необязателен. Оценка 0 участвует в среднем балле. |
| Конфликт | lockAttempt блокирует пару работы и зачисления. При устаревшей revision вернётся 409. Перечитайте карточку, сохранив неотправленный текст локально. |

### Срок, опоздание и долг

Последний допустимый момент наступает за одну микросекунду до следующей полуночи по Москве. Сдача в 23:59:59.999 укладывается в срок. В 00:00:00 следующего дня она принимается с отметкой late.

Для просроченной обязательной работы долг возникает в missing, draft и returned. Черновик исправления остаётся на доработке. После отправки долг снимается. Закрытые и временно приостановленные работы исключаются из расчёта долга.

`GET /api/homework/grades?group=<UUID>&format=xlsx` возвращает ведомость преподавателя. Без format=xlsx ответ приходит в JSON. Сверяйте оба представления через report() в lib/gradebook.ts.

## Общий каталог страны
<!-- Курс | app/api/admin/catalog/route.ts · lib/server/catalog-extensions.ts · lib/server/catalog-update.ts -->

Для `/[lang]/admin?tab=catalog` и `/api/admin/catalog` нужна роль admin. POST проверяет источник запроса, роль и блокировку в базе данных.

### Выгрузка и выбор раздела

| Параметры GET | Ответ |
| --- | --- |
| format=json | По умолчанию возвращаются items, installed (030) и additions (032). Проверяйте canAdd и needsMigration у выбранного раздела. |
| format=xlsx | section=all выгружает 35 действующих разделов. Для отдельной книги укажите имя раздела. Архивы OldCompanies, OldJobs, OldLabor и части OldNews выгружаются отдельно. |
| format=xlsx&mode=add | Укажите один раздел, например section=Jobs. Ответ содержит шаблон catalog-add-1. С section=all или ZIP режим add даёт 400. |
| format=templates | Без mode=add выдаёт catarium-templates.zip. В нём «Разделы.txt» и 39 книг при наличии OldNews. Из них 35 для текущих разделов, три для OldCompanies, OldJobs, OldLabor и одна для последней части OldNews. |
| format=zip | Иллюстрации и файлы WebP из campus.catalog_asset. |
| format=bundle | Общая книга, архивные книги, изображения и оглавление. Для загрузки распакуйте ZIP. |

### Проверка и запись

Передайте `POST /api/admin/catalog?section=Jobs` с multipart-полями file (один XLSX), action=preview и mode. По умолчанию update сверяет ключи и защищённые поля. В общей книге catalog-1 версии листов хранятся в Meta. При section=Jobs проверяется только Jobs. Пропуск строки сохраняет запись.

При mode=add начните со второй строки. Ключи проверки дублей заданы в identity и extensions. Для Politicians это name, для News и LaborNews пара day и title_ru. После добавления Events или News заново скачайте шаблон Coverage или Press соответственно. Укажите имена изображений в книге, передайте файлы в images. До 50 JPG, PNG или WebP по 5 МиБ и до 24 Мп. Лимит запроса 10 МиБ плюс 64 КиБ.

В транзакции REPEATABLE READ сервер берёт блокировку campus.catalog. Предпросмотр откатывает запись до точки сохранения. Ответ включает digest, added, updated, count, counts, images и diff. Повторите запрос с action=apply и полученным digest. Ошибка данных даёт 422, конфликт версии или digest даёт 409. Запись журналируется в campus.catalog_log.

### Хранение и чтение

В расширенных листах code() использует record_id новой строки. Такие строки хранятся в editorial по ключу `extra/<лист>`, кроме Effects. В campus.effect_entries уникальна пара story и reason. Представление campus.results суммирует изменения по сюжету и объединяет причины на языке выпуска.

applyCatalog() читает editorial и delivery из campus.catalog_config. Правка группы имеет приоритет. Если политик указан автором или объектом публикации и отсутствует в study_terms.snapshot, группа её не увидит. Выданные работы с архивом сохраняют свой срез.

> GET /api/catalog/images/[sha] выдаёт WebP по SHA-256. Без сеанса, при неверном ключе или отсутствии файла вернётся 404.

## Связи записей каталога
<!-- Курс | lib/server/catalog-sections.ts · lib/server/catalog-add.ts · lib/server/catalog-book.ts · lib/server/catalog-data.ts -->

В catalog-sections.ts массив sources задаёт поля и ключи листов. inventory() добавляет части OldNews по 3000 строк. Для всех 35 действующих разделов доступны add и update. Изменение порядка столбцов нарушает контракт Excel.

### Пример двух связанных импортов

1. Получите `GET /api/admin/catalog?format=xlsx&section=Events&mode=add`. В строке на каждый язык задайте один event_code, одинаковые day, company_id и ministry_name. Для language допустимы ru, en и zh. Заполните остальные столбцы по образцу. Проверьте и примените книгу через POST с section=Events.

2. Скачайте свежий шаблон для Coverage. На листе «Справочник» найдите event_id и язык добавленного события. Для каждой пары разрешена одна запись на desk. Версия 0 видна участникам с даты события. Версии 1 и 2 доступны преподавателю.

3. Повторите preview и apply для Coverage с новым digest. Прочитайте статью на выбранном языке под обеими ролями. Проверьте, что в ответе студенту отсутствует editorialSources.

### Как проверить связность

| Источник | Зависимые строки и ограничения |
| --- | --- |
| Politicians | Добавьте образование через Education по politician_uuid и sequence_number. PartyMembers допускает одну строку на политика. При смене партии обновите её. |
| Companies | В Jobs и Production используйте company_id. У сюжетной вакансии защищены company_id, opens, closes и employment_type. |
| News | Press ссылается на дополнительную фоновую статью по id. День берётся из News. Для Press и Coverage без подходящих исходных записей номер в примере условный. |
| Experts, Leaders | В Comments поле kind выбирает справочник author_id. Значение comments соответствует экспертам, opinions — лидерам мнений. Поле story принимает 1–45. |
| Documents | Для DocumentValues и Rates поле document должно совпадать с номером документа. В исходных текстах Documents сохраняйте набор переменных в фигурных скобках. |
| Effects | К исходным суммам добавляются pay_delta и profit_delta. При проверке учитываются накопленные изменения зарплаты, прибыли и баланса по компании. |

> Ключи связей проверяются при загрузке. Если исходная запись создана после выгрузки шаблонов, заново запросите зависимый лист. Для обновления добавленных строк сохраните record_id.

## Редактор материалов
<!-- Курс | lib/server/course-revision.ts · lib/server/course-data.ts · db/025_course_revision.sql · db/026_course_commands.sql -->

Маршрут `/[lang]/study/materials` доступен преподавателю. Запрос к study_groups отбирает строки по teacher_id. Для одной группы redirect() ведёт в /[lang]/study/[group]/materials, для нескольких выводится список по семестрам, без групп доступна ссылка на /[lang]/study.

Страница группы проверяет UUID и владельца. По умолчанию сервер читает только имя группы для Materials. CourseActions передаёт group в /[lang]/homework, /[lang]/homework/plan и /[lang]/study. Для кризиса добавляется events=crisis. План получает группу через /api/curriculum.

SectionCards строит 12 ссылок на `exchange?section=<ключ>` без предзагрузки. Для отдельной ленты есть ссылка на materials/news. Подписи задаёт titleFor(). При section=References поиск в браузере идёт по id и name из label_ru. Полный справочник доступен через API.

При `?view=story` сервер вызывает view(user.id, group) и передаёт результат в StoryEditor. В исходном наборе «АВЕНТЫ» 26 записей, включая 4 новости, 12 публикаций, 8 документов и по одной записи для справочников и фактов.

### Как выбирается текст

Для группы и дня `courseAt()` берёт последнюю привязку course_binding с effective_day не позднее выбранного дня. Если привязки нет, используется корневая редакция. Для каждой пары kind и stable_id сервер проходит цепочку parent_id до ближайшей сохранённой записи.

<!-- diagram:course -->

### Редактирование одной записи

`GET /api/course-materials?group=<UUID>` читает редакцию. Добавьте kind, id и choice для скачивания XLSX одной строки. Все команды POST в JSON содержат group, baseRevision, revision, requestId и action.

| action | Что делает сервер |
| --- | --- |
| save | Принимает row с kind News или Posts, id, choice и локалями ru, en, zh. Менять можно будущие тексты. Правка отменяет прежнюю проверку. |
| check | Сверяет изменения, создаёт import_batch с digest и сроком 30 минут. Перед публикацией проверяется состояние редакции. |
| publish | Требует batchId и digest. Пишет course_binding на свободный будущий день. Уже открытые материалы защищены. |
| restore | Принимает source с ID прежней редакции. Восстановление создаёт копию для будущих дат и проходит проверку заново. |

Для повтора команды сервер читает course_command по actor и request_id. При конфликте обновите редакцию. Для исторической работы проверьте сохранённые данные release_source, даже если группа уже перешла на новую версию.

## Обмен CSV и XLSX
<!-- Курс | lib/course-exchange.ts · lib/server/exchange-files.ts · lib/server/exchange-check.ts · lib/server/exchange.ts -->

Без section, from_day и to_day страница `/[lang]/study/[group]/materials/exchange` проверяет UUID и владельца, выводит SectionCards без catalogue(). Иначе проверяет scopeSchema. Для Companies и References функция usesDayRange() скрывает выбор дат. CourseDateInput переводит день в дату через courseDate(origin, day), обратно через courseDay() и onDay().

### Формат выгрузки

```http
GET /api/course-materials/exchange?group=<UUID>&section=materials
    &from_day=1&to_day=180&format=xlsx&locale=ru
```

Соедините строки без пробелов. Страница подставляет materials и дни 1–180. API требует group, section, from_day и to_day. Без format вернётся JSON с revision, учитывающей последнюю запись campus.catalog_log вне архивов Old*.

| section | Состав и ограничения |
| --- | --- |
| materials | News, Posts и LaborNews отбираются по дню, Jobs по пересечению сроков, Production по пересечению с месяцем. Границы включены. Companies и References всегда целиком. |
| templates | Tasks по пересечению сроков, Metrics и Facts по day. Связь с Tasks через task_id. Доступ к закрытым фактам есть у владельца. |
| Имя одного листа | Например, Jobs. Для company_id берите id из References с типом company. В XLSX обязательны Meta и References. В CSV служебные поля повторяются в строках. |

В Meta и служебных полях CSV значение schema_version равно 2 для materials, Companies, Jobs, Production и LaborNews. Остальные разделы используют 1. Сохраняйте course_id, base_revision и section исходной выгрузки.

CSV использует UTF-8 с BOM и разделитель «точка с запятой». В текстовых полях начальные знаки формул экранируются апострофом. Исходный апостроф удваивается. Для новых строк используйте временный ID вида new-001. Пропуск строки сохраняет её, очистка необязательного поля показывается отдельно.

### Проверка и сохранение импорта

Для проверки отправьте на тот же URL POST multipart с одним file и полем meta. В JSON для meta укажите action со значением check, requestId и revision. Для одной строки задайте format=form и вместо file передайте fields с JSON всех колонок и строковыми значениями.

При section=References функция decode() сопоставляет строки по id и сверяет все поля. Успех даёт 200 и число строк в unchanged. При изменении или пропуске строки получите 422 с кодом READ_ONLY, полями sheet, row и column. В других книгах лист References тоже защищён, но его строки в unchanged не входят. Для справочника format=form вернёт 400.

Для confirm повторите данные с digest, groups, effectiveDay и новым requestId. Сервер сохраняет версию в course_import. Группа увидит её только после публикации. Ответ 201 содержит version и idMap, точный повтор даёт 200 с прежней картой ID. Без изменений версия не создаётся. При 409 скачайте свежую выгрузку и повторите проверку.

## Правила изменения материалов
<!-- Курс | lib/server/exchange-content.ts · lib/server/exchange-check.ts · lib/server/course-delivery.ts -->

В обмене преподавателя ключ строки образуют лист и id. overlay() объединяет поля с сохранёнными данными. checkRows() проверяет и зависимые строки вне файла. При row=0 проверьте такие связи.

### Статьи и публикации

Для News, LaborNews и Posts компонент PublicationPicker ищет по id, title и body на языке интерфейса, фильтрует по дню и показывает по 30 строк. Выбор по умолчанию — самый ранний выпуск от next до last, затем первая строка или new для пустой выборки. Для нового поста day равен max(next, from_day), если эта дата не позже min(last, to_day). Иначе поле пустое.

| Лист | Правила записи |
| --- | --- |
| News | У существующей статьи можно менять заголовок, текст и ссылки на факты. Сохраняйте id, день, вид main или background, автора и привязку к объекту. Добавляет только администратор через общий каталог. |
| LaborNews | Выпуск рынка труда с kind=labor. Преподаватель может править существующие строки. marketBulletin() выбирает title и body основной статьи по id, равному дню, и языку. |
| Posts | Для новой записи используйте blog, vk или telegram. Укажите либо author_id, либо author_role. В существующих записях суффиксы #2 и #3 обозначают варианты одного текста. |

Для каждого языка ru, en, zh нужны поля body. В статьях обязательны три title. У записи Posts заголовки можно пропустить все вместе. Перечислите ключи фактов в fact_ids через запятую без повторов. Набор переменных должен совпадать во всех переводах. Функция assignIds() заменяет временный id вакансии в object_id, fact_ids и подстановках текста на один и тот же UUID.

### Вакансии, компании и производство

| Лист | Ограничения |
| --- | --- |
| Jobs | Положительные целые границы оплаты в KAT, salary_max от salary_min до 99 999 999. Для project обязателен last_day. При regular пустое значение означает день 180. Поля description, location и requirements имеют языковые суффиксы. Каждое требование занимает отдельную строку. |
| Companies | Для существующей компании сохраните id и имена. Обязательны employee_count, average_salary, authorized_capital, net_profit и balance. Только два последних поля допускают отрицательные суммы. Валюта KAT. |
| Production | period_start имеет вид YYYY-MM-01. При правке месяц сохраняется. Передавайте volume вместе с unit. Новый объём допускает два знака после запятой. Исходное значение с тремя знаками можно вернуть без правки. Для связи нужны partner_id другой компании и relation на трёх языках. |

До публикации проверьте срок вакансии. Новая запись может открыться с дня публикации или позже. Для уже открытой сохраняются компания и first_day. Для вакансий, определяемых storyJob(), также защищены last_day и employment даже до открытия.

> Если в отчёте и файле расходятся показатели компании, проверьте день среза. Функция courseRows() применяет к базовым показателям Companies результаты проектов по указанную дату. pay_delta влияет на среднюю зарплату, profit_delta на прибыль и баланс.

## Новости группы из Excel
<!-- Курс | app/api/course-materials/news/route.ts · lib/server/news-book.ts · lib/server/group-news.ts -->

Страница `/[lang]/study/[group]/materials/news` передаёт NewsWizard состояние teacherNews(). Нужны роль teacher, UUID своей группы и незавершённый семестр. Все запросы идут на /api/course-materials/news с query-параметром group. Для POST требуется sameOrigin(). Ответы имеют Cache-Control: private, no-store.

| Запрос | Данные и ответ |
| --- | --- |
| GET | news.xlsx с тремя статьями. |
| POST, action=read | В multipart передайте file с расширением .xlsx. В ответе {rows}. Чтение не меняет ленту. |
| POST, action=publish | В multipart передайте строку command с JSON. В ответе {revision} с новым номером. Значение plan: null возвращает ленту курса. |

### Чтение книги

readNews() выбирает первый лист «Новости» или News без учёта регистра, иначе первый лист книги. До 100 столбцов. Первая строка задаёт поля. «Заголовок» (title) и «Текст» (body) обязательны, пределы 400 и 32000 знаков. «Автор» (author) и «Рубрика» (category) допускают 200 и 90. Пропущенные необязательные поля возвращаются пустыми строками. Пустые записи пропускаются.

Допустимо от 1 до 1800 статей. Файл до 10 МиБ, после распаковки до 50 МиБ. На обрамление multipart отведено ещё 64 КиБ. После чтения проверяются JSON.stringify(rows).length до 2000000 и до 50000 совпадений suggestions(). Те же границы применяются при публикации.

### Пример для трёх строк

В сеансе владельца группы возьмите rows из ответа read, group из URL страницы, day и revision из teacherNews(). При первой публикации в день 7 с доступным днём 8 команда выглядит так.

```ts
const plan = { rows, excluded: [], percent: 5, source: "mixed",
  mode: "gradual", perDay: 2, start: 7 }
const body = new FormData()
body.set("command", JSON.stringify({ revision: 0, day: 7, plan }))
const url = "/api/course-materials/news?group=" + group + "&action=publish"
const response = await fetch(url, { method: "POST", body })
```

> 403 denied означает отказ в доступе. Проверьте формат команды при 400 invalid, размер при 413 size. При 422 проверьте error. Для книги возможны file, header, duplicate, empty, size или номер строки. Для расписания возвращается schedule.

## Варианты и выдача новостей
<!-- Курс | lib/news-import.ts · db/034_group_news.sql · app/api/news/lib/schedule.ts · lib/server/release-data.ts -->

В транзакции teacherNews() блокирует строку study_groups через FOR UPDATE и повторно сверяет revision и day. При 409 changed заново прочитайте состояние группы. Сервер добавляет origin и вставляет строку в group_news_edition. Ключ (group_id, revision) допускает версии 1–249999. Сохраняются teacher_id, published_at и plan типа jsonb. Возврат к курсу создаёт следующую версию с SQL NULL.

### Расписание для индекса i от нуля

| Поле | Правило |
| --- | --- |
| mode = all | start равен текущему дню группы. Все строки доступны сразу. |
| mode = gradual | assignedDay() возвращает start + floor(i / perDay). При start=7 и perDay=2 три статьи откроются в дни 7, 7 и 8. Прошедшие выпуски доступны сразу. |
| Границы | Целые start от 1 до 180 и perDay от 1 до 1800. Последняя статья должна выйти не позднее min(180, ends − origin + 1). |
| Идентификатор | importedArticles() берёт 500000000 + revision × 2000 + i. Время публикации задаёт publicationTime(origin, d, "19:00"). |

### Числа в тексте

suggestions() ищет числа в заголовке и тексте, разделённых переводом строки. Ключ имеет вид «индекс-смещение». В excluded передавайте только найденные ключи. renderRow() сохраняет исходный текст исключений. Для процентов и сумм меньше 100 единиц точность составляет не менее двух десятичных знаков.

replacement() использует целое amount в единицах последнего разряда. Предел равен floor(amount × percent / 100), где percent от 0 до 30. Начальное значение генератора зависит от числа, точности, признаков суммы и процента и ceil(variant / 2). В паре направления противоположны. При 5% число 300 из первой статьи даёт 313 для варианта 1 и 287 для 2. При нулевом пределе или варианте 0 сохраняется оригинал.

### Чтение ленты и архива

Для source=mixed статьи дополняют курс. При source=own выдаются только статьи группы, customOnly=true, groupDay опущен. Граница выдачи равна active.groupDay ?? active.news_day ?? 1. article() проверяет ID в доступной части ленты. При выгрузке mixed.ts использует groupFeed.

> feedFor() читает groupNews из frozenSources(). Если в срезе нет плана, сохраняется лента курса. Только при отсутствии среза используется последняя версия группы.

## Публикация пакета
<!-- Курс | lib/server/publication.ts · lib/server/course-upload.ts · db/028_course_publication.sql -->

`POST /api/course-materials/publication` принимает JSON от преподавателя. Один пакет может менять материалы нескольких групп. Сервер применяет изменения для всех выбранных групп в одной транзакции.

### Хранение пакета

Для публикации нужны таблицы миграции 028. Функция courseAt() читает course_delivery по revision_id. База должна содержать эту таблицу даже для групп без собственных публикаций.

| Таблица | Назначение |
| --- | --- |
| course_packet | Пакет владельца с группой-источником, digest, payload и временем истечения. Срок по умолчанию составляет 30 минут. |
| course_delivery | Содержимое публикации, связанное с редакцией и пакетом. Ключом служит revision_id. |
| course_packet_action | Результат publish или cancel для пары owner_id и request_id. Хранит ссылку на пакет и контрольную сумму команды. |

### Что отправляет клиент

Для validate и publish передайте source (UUID исходной группы), groups (целевые группы без повторов), effectiveDay, requestId и baseRevision. Для каждой команды нужен отдельный requestId. Для проверки файла напрямую используйте validate в meta маршрута обмена.

| action | Дополнительные поля и результат |
| --- | --- |
| validate | Передайте version для сохранённого импорта или restore для восстановления редакции. Ответ содержит batchId, digest, expiresAt и previews. |
| publish | Передайте batchId и digest. Сервер повторно сверяет группы, срок и зависимости в транзакции. При 409 проверьте changedRows и заново выполните validate. |
| cancel | Передайте action, batchId, source и requestId. Сервер помечает пакет как cancelled и очищает payload. |

### Ограничения и ошибки

Модуль course-upload.ts ограничивает файл до 10 МиБ, распакованные данные до 50 МиБ, число строк данных до 10 000 и длину ячейки до 32 000 символов. Формулы, макросы и внешние ссылки запрещены.

При ответе 409 с path равным expiresAt заново проверьте пакет. Сервер сравнивает expires_at с now() в PostgreSQL. Срок действия составляет 30 минут с момента создания. Повтор публикации с теми же параметрами и requestId возвращает сохранённый результат.

## Тестирование приложения
<!-- Эксплуатация | scripts/check-curriculum.ts · scripts/check-gradebook.ts · scripts/check-press.mjs -->

Для проверки учебного плана, ведомости и публикаций запускать Next.js и PostgreSQL не требуется. Интеграционные проверки проводите на отдельной базе.

### Проверки без базы данных

Выполните команды из корня проекта. Переменная JITI_ALIAS нужна для разрешения импортов вида `@/lib/server/crisis` при запуске модулей вне Next.js.

```sh
export JITI_ALIAS="$(node -p 'JSON.stringify({"@": process.cwd()})')"
pnpm exec jiti scripts/check-curriculum.ts
pnpm exec jiti scripts/check-gradebook.ts
pnpm exec jiti scripts/check-press.mjs
pnpm exec jiti scripts/check-news-import.ts
```

| Скрипт | Что проверяет |
| --- | --- |
| check-curriculum.ts | Зависимости заданий, доступность источников, срок в границах семестра и расчёт долга для закрытых и необязательных работ. |
| check-gradebook.ts | Оценку 0, возврат на доработку, пустые группы и совпадение данных после записи и повторного чтения XLSX. |
| check-press.mjs | Уникальность ID и текстов, даты выпусков, совпадение переводов по ID и подстановку значений для разных вариантов. |
| check-news-import.ts | Чтение XLSX, даты, расписание, пределы отклонений и совпадение с предпросмотром. |

### Интеграционные сценарии

Подготовьте две группы с разными преподавателями и по одному студенту в каждой. Используйте отдельные сеансы. Сопоставьте ответы API с записями в базе.

| Действие | Ожидаемое поведение |
| --- | --- |
| Повторить publish | Отправьте идентичный запрос на /api/homework с прежним requestId. Вернётся тот же work. В homework_release останется одна запись. |
| Проверить кэш | Запросите /api/homework и /api/homework/file?id=<UUID> через один прокси из двух сеансов. У владельца проверьте заголовок Cache-Control со значением private, no-store. Второй студент видит свои работы и получает 404 для чужого файла. |
| Отправить два решения | Выполните grade и return с одной revision и разными requestId. Сохранится одно решение. Второй запрос получит 409. |
| Изменить материал | Откройте выданную работу после публикации новой редакции. У студента, уже отправившего работу, архив должен вернуть прежние материалы. У студента с черновиком материалы и ключ проверки должны обновиться. |
| Проверить импорт | В выгрузке Posts замените строки на 10 000 новых с разными временными ID. Отправьте файл на /api/course-materials/exchange с format=xlsx и action=check в meta. Одновременно запросите /api/homework как студент. Проверьте доступность кабинета, added=10000 и отсутствие новой записи в course_import. Отдельно замерьте передачу файла и проверку данных. |

## Архив поставки и образ Docker
<!-- Эксплуатация | deploy/release.sh · deploy/snapshot.mjs · Dockerfile · .dockerignore · deploy/runtime-check.mjs -->

Скрипт deploy/release.sh упаковывает файлы рабочего дерева. Перед запуском проверьте, что в output/pdf лежат catarium-developer-guide.pdf и catarium-teacher-guide.pdf. Если файл переименован или отсутствует, deploy/snapshot.mjs остановится с ENOENT.

### Проверка состава архива

```sh
sh deploy/release.sh release
(cd release && sha256sum -c SHA256SUMS)
tar -tzf release/catarium-university.tar.gz | sed 's|^\./||' |
  grep -E '^(instrumentation.ts|db/course-(seed.mjs|pilot.json))$'
```

На macOS для проверки суммы используйте `shasum -a 256 -c SHA256SUMS` в каталоге release. Последняя команда должна показать три пути. instrumentation.ts запускает календарь, course-seed.mjs записывает исходную редакцию, course-pilot.json нужен и для сборки приложения.

В deploy/snapshot.mjs списки roots и allowed определяют состав поставки. В .local-pg/snapshots скрипт создаёт каталог с копией source и перечнем manifest.json. В архив входит содержимое source. При «Source changed during export, retry» дождитесь окончания записи и повторите упаковку.

### Контейнер с внешней базой PostgreSQL

Соберите образ из корня поставки. Dockerfile использует node:24-bookworm-slim, pnpm 10.33.2 и `next build --webpack`. Заранее подготовьте внешнюю БД. В DATABASE_URL укажите адрес, доступный из сети контейнера.

```sh
docker build -t catarium:local .
docker run --rm --env-file /etc/catarium/app.env \
  -p 127.0.0.1:3000:3000 catarium:local
```

| При старте | Условие |
| --- | --- |
| runtime-check.mjs | NEXTAUTH_URL содержит только публичный HTTPS-адрес. NEXTAUTH_SECRET имеет длину от 32 символов. Уберите SEED_DATABASE_URL и OPERATOR_DATABASE_URL. |
| Роль и данные | Скрипт проверяет ограничения роли catarium_app, наличие не менее 361 записи в politician и хотя бы одной строки в course_record. |
| Доступ на чтение | LIMIT 0 проверяет SELECT для scenario_template, course_binding, study_assignments, homework, catalog_config, catalog_asset, scenario_period и scenario_crises. При добавлении в каталог ensureAdd() проверяет INSERT по politician.uuid (032), для Genders и Effects также наличие campus.effect_entries (033). При отсутствии миграции ответ 409. |
| Next.js | При ошибке проверки контейнер завершает работу. При успехе Next.js слушает 0.0.0.0:3000 от имени node. На хосте порт доступен через 127.0.0.1. |

> На одном хосте процесс systemd и приведённая команда Docker занимают один порт. Выберите один способ запуска или измените привязку порта и адрес upstream в Nginx.

## Обновление схемы PostgreSQL
<!-- Эксплуатация | deploy/README.md · db/031_scenario_periods.sql · db/033_catalog_extensions.sql · db/034_group_news.sql -->

Пример рассчитан на действующую БД с установленными миграциями по 029 включительно. Проверьте номер по журналу установки и составу схемы. Для пустой БД используйте deploy/bootstrap.mjs.

### До переключения приложения

Остановите процессы приложения, включая автоматическую выдачу. Сохраните текущую сборку и резервную копию public и campus. Сначала проверьте восстановление и обновление на отдельной копии. Зафиксируйте состав групп, номера вариантов, сроки и оценки для сверки.

### Применить недостающие миграции

Выполните из корня новой поставки в сеансе владельца БД. Параметр -1 объединяет команды одного файла в транзакцию. При ошибке предыдущие файлы уже применены. Проверьте причину и возобновите с первого неприменённого файла.

```sh
(
  set -eu
  : "${SEED_DATABASE_URL:?}"
  for file in db/030_catalog.sql db/031_scenario_periods.sql \
              db/032_catalog_add.sql db/033_catalog_extensions.sql \
              db/034_group_news.sql db/035_assignment_refresh.sql
  do
    psql "$SEED_DATABASE_URL" -X -v ON_ERROR_STOP=1 -1 -f "$file"
  done
)
```

### Проверки перед запуском

| Объект | Ожидаемый результат |
| --- | --- |
| campus.catalog_config | Роль catarium_app читает настройки и campus.catalog_asset. Для проверки добавления нужна привилегия INSERT на politician.uuid. |
| scenario_crises | Для прежних кризисов совпадают группа и начало. В scenario_period поле ends учитывает замену. После 031 приложение записывает запуск через scenario_run. |
| campus.effect_entries | Разрешены SELECT, INSERT и правка сумм и текстов причин. У каждого из 45 сюжетов в campus.results по строке на язык. |
| group_news_edition | Роль catarium_app имеет SELECT и INSERT. После установки 034 исходная лента остаётся доступной. |

```sql
SELECT to_regclass('public.group_news_edition');
SELECT story, count(*) AS rows_total, count(DISTINCT language) AS languages
FROM campus.results GROUP BY story ORDER BY story;
```

Выйдите из сеанса владельца. Проверьте конфигурацию от имени приложения через runtime-check.mjs и preflight.mjs. После запуска откройте существующую работу, сверьте доступ к источникам и вложениям. Для отката восстановите совместимую пару сборки и базы.

## Служба и восстановление
<!-- Эксплуатация | deploy/preflight.mjs · deploy/catarium.service · deploy/nginx.conf · deploy/backup.sh -->

На Linux systemd запускает Next.js от имени catarium из /opt/catarium/current. Служба читает /etc/catarium/app.env. Внешние запросы принимает Nginx.

### Подготовка службы

Создайте для службы пользователя и группу catarium. Клонируйте репозиторий в новый каталог. В нём от обычного пользователя выполните сборку.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
```

В файле службы сверьте путь /usr/bin/node, WorkingDirectory и ReadWritePaths для кэша. В deploy/nginx.conf укажите публичный домен и пути к сертификатам. Подключите конфигурацию в блоке http.

### Проверка окружения и запуск

При обновлении остановите все экземпляры приложения и выдачу заданий. Сделайте резервную копию схем public и campus и проверьте её восстановление. От имени владельца БД примените недостающие миграции по порядку. После 031 прежняя сборка не сможет записать кризис в campus.scenarios, поскольку роль catarium_app теряет право INSERT.

Направьте /opt/catarium/current на новую сборку. В Bash выполните проверки ниже. При ошибке прервите запуск. Проверка SMTP не отправляет письмо.

```bash
node --env-file=/etc/catarium/app.env deploy/runtime-check.mjs
node --env-file=/etc/catarium/app.env deploy/preflight.mjs
install -d -o catarium -g catarium /opt/catarium/current/.next/cache
install -m 0644 deploy/catarium.service deploy/catarium@.service /etc/systemd/system/
nginx -t
systemctl daemon-reload
systemctl enable --now catarium.service catarium@{3001..3007}.service
systemctl status catarium.service catarium@{3001..3007}.service
journalctl -u catarium -n 80 --no-pager
```

Проверьте процессы на 127.0.0.1, порты 3000–3007. У всех общий app.env, календарь работает на порту 3000. Для приложения нужно до 64 подключений к БД. Перезагрузите Nginx и проверьте вход и сдачу PDF через HTTPS.

### Резервная копия и откат

Для `sh deploy/backup.sh` задайте PGSERVICE и BACKUP_DIR в сеансе резервного оператора. Скрипт создаёт pg_dump в формате custom и проверяет оглавление. Отдельно сохраните сборку, public, конфигурацию, роли и секреты с ограниченным доступом.

Восстановите дамп в пустую изолированную БД с подготовленными ролями.

```sh
pg_restore --exit-on-error --no-owner --dbname=catarium_restore_test "$DUMP"
```

Проверьте вход, срез и скачивание PDF. Для отката остановите запись, сохраните новые данные и верните совместимые версии кода и схемы БД.

## Диагностика
<!-- Эксплуатация | lib/server/db.ts · lib/server/release-data.ts · app/api/homework/route.ts · deploy/nginx.conf -->

Чтобы найти запрос в журналах, сопоставьте время, путь, HTTP-статус и requestId из ответа приложения. Не записывайте в журнал cookies, одноразовые ссылки, тела форм и содержимое работ.

### Загрузка завершается с 413

| Маршрут | Пример Nginx | Обработчик Next.js |
| --- | --- | --- |
| /api/homework | 21m | Запрос до 21 МиБ. PDF до 20 МиБ. Нужен Content-Length. |
| /api/profile | 6m | Аватар до 5 МиБ. Тело запроса до 5 МиБ плюс 16 КиБ. |
| /api/course-materials | 11m | Файл до 10 МиБ. Для тела добавлено 16 КиБ на служебные поля. |
| /api/course-materials/exchange | 11m | Файл до 10 МиБ и 64 КиБ на служебные поля. |
| /api/course-materials/news | 11m | До 10 МиБ и 64 КиБ на форму. До 1 800 новостей. |
| /api/admin/catalog | 11m | Тело запроса с книгой и всеми изображениями до 10 МиБ плюс 64 КиБ. |

В deploy/nginx.conf все маршруты используют группу catarium_app. При обновлении старого файла перенесите все правила загрузки и настройки балансировки. Для входа с общего IP предусмотрен отдельный резерв в 220 запросов. У регистрации и восстановления доступа свой резерв в 60 запросов.

Выполните `nginx -t`. После успешной проверки выполните `systemctl reload nginx` и повторите загрузку через внешний адрес.

### Типовые отказы

| Симптом | Что сверить |
| --- | --- |
| 401 после входа | Адрес NEXTAUTH_URL, cookie, users.blocked, роль и session_version. После сброса пароля нужен новый вход. |
| 403 при POST | Заголовок Origin, роль и привязку группы. Для PDF также нужен X-Homework-Upload со значением 1. |
| 404 на скачивании | fileId текущей попытки, владельца зачисления и submitted_at для преподавателя. Закрытое вложение тоже даёт 404. |
| 409 при выдаче | Сверить code и path. При STALE_PREVIEW запросить новый предпросмотр. При ошибке экспорта проверить целостность среза. |
| Автовыдача стоит | Убедиться, что в сборке есть instrumentation.ts. Сверить фазу плана, семестр и журнал Calendar group failed. |
| 503 при регистрации | Проверить mailReady(), SMTP и параметры TLS. Проверка подключения сама по себе не подтверждает доставку. |

## Версии зависимостей
<!-- Справочник | package.json · pnpm-lock.yaml · .npmrc -->

В таблице приведены версии прямых зависимостей корневого приложения из pnpm-lock.yaml. Для воспроизведения окружения используйте pnpm {{pnpm}} и `pnpm install --frozen-lockfile --ignore-scripts`.

<!-- dependency-versions -->

Проверяйте установленные пакеты командой `pnpm list --depth 0`. Для поиска источника транзитивной зависимости используйте `pnpm why`, например `pnpm why unzipper`. Учитывайте ограничения pnpm.overrides в package.json.

## API кабинета и курса
<!-- Справочник | app/api · lib/server/auth.ts · lib/server/release-http.ts -->

Пути от корня сайта. Язык обычно передаётся в locale. Методы перечислены по экспортам route.ts. Для маршрутов с несколькими действиями проверяйте action.

<!-- api:work -->

### Навигация по коду

Для пути /api/homework/preview откройте app/api/homework/preview/route.ts. Схемы тела вынесены в lib/server/homework-release.ts. Для /api/course-materials/exchange параметры запроса и meta находятся в lib/server/exchange.ts.

## API учебных источников
<!-- Справочник | app/api/news/lib/schedule.ts · lib/server/api.ts · lib/server/politics.ts · lib/server/market.ts -->

Квадратные скобки обозначают динамическую часть маршрута Next.js. Подставляйте идентификатор из ответа списка в рамках текущего варианта. При смене работы, дня или языка заново запрашивайте данные для выбранного контекста.

<!-- api:world -->

### Добавление маршрута

В закрытом обработчике проверьте сеанс, роль и принадлежность объекта. Используйте studyContext() для выбора дня и варианта. Для архивных данных учитывайте readingEdition() и courseRows(). Добавьте тесты чужой группы, недоступного дня и сохранённого среза.
