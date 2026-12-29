# Локальный запуск

[На главную](../README.md) · [Установка в вузе](../deploy/README.md)

Используйте Node.js 24, pnpm 10.33.2 и отдельную PostgreSQL 17. Для локального запуска достаточно одного процесса Next.js. Команды выполняются из корня клона.

## Подготовка

```sh
pnpm install --frozen-lockfile --ignore-scripts
test -f .env.local || cp .env.example .env.local
chmod 600 .env.local
openssl rand -hex 32
```

Внесите сгенерированное значение в `NEXTAUTH_SECRET` в файле `.env.local`. Сохраните `NEXTAUTH_URL=http://localhost:3000`. В `DATABASE_URL` укажите порт тестовой базы и пароль роли `catarium_app`. Для проверки подтверждения почты и восстановления доступа настройте тестовый SMTP с TLS.

Для новой базы выполните [создание ролей и загрузку материалов](../deploy/README.md#база-данных). Установщик получает `SEED_DATABASE_URL` в сеансе терминала. Приложение подключается к этой же базе с правами `catarium_app`.

## Вход

```sh
pnpm dev
```

Откройте [страницу входа](http://localhost:3000/ru/login). Создайте [оператора и первые учётные записи](../deploy/README.md#первый-вход) во втором терминале. Для команды `deploy/access.mjs` задайте `NEXTAUTH_URL=http://localhost:3000` и строку подключения оператора к тестовой БД. Ссылка из консоли позволит установить пароль без отправки письма.

## Проверки

Сценарии ниже работают без подключения к базе. Запускайте их из корня проекта.

```sh
export JITI_ALIAS="$(node -p 'JSON.stringify({"@": process.cwd()})')"
node scripts/check-config.mjs
pnpm exec jiti scripts/check-locales.ts
pnpm exec jiti scripts/check-curriculum.ts
pnpm exec jiti scripts/check-gradebook.ts
pnpm exec jiti scripts/check-press.mjs
pnpm exec jiti scripts/check-news-import.ts
pnpm exec tsc --noEmit
pnpm lint
```

Остановите `pnpm dev` перед проверкой производственной сборки в этой же папке.

```sh
pnpm build
pnpm start
```

[Техническое руководство](../output/pdf/catarium-developer-guide.pdf) содержит описание API, порядок интеграционных проверок и пример запуска контейнера с внешней PostgreSQL.

### Реестры и языки

В отдельной учебной БД сразу после установки, до внесения собственных данных, проверьте выгрузки за 180 дней. Тест читает исходные таблицы и воспроизводит изменения для двух номеров вариантов без записи в базу. Он сверяет числовые значения, идентификаторы, количество полей и отсутствие кириллицы в стандартном английском и китайском наборе. Пользовательские материалы не входят в проверку.

```bash
export JITI_ALIAS="$(node -p 'JSON.stringify({"@": process.cwd()})')"
node --env-file=.env.local node_modules/jiti/lib/jiti-cli.mjs scripts/check-registry.ts
node --env-file=.env.local node_modules/jiti/lib/jiti-cli.mjs scripts/check-catalog-locales.ts
```
