# Catarium · installation and first class

[简体中文](zh.md) · [Project home](../README.md) · [Agent runbook](../AGENTS.md)

Catarium simulates 180 days in a fictional country. Each group follows one calendar. Each student gets a consistent version of the data across the public registers, news, social posts, companies and vacancies. A new installation includes the teaching dataset and starts with **zero accounts**.

## 1. Decide what to install

These commands target a **new Linux installation** using Bash, systemd, Nginx, OpenSSL, Git, curl, system-wide Node.js 24, pnpm 10.33.2 and PostgreSQL 17 with its client tools. Allow for eight application processes, up to 64 database connections plus operational headroom, DNS, HTTPS and outbound SMTP. Confirm the target host, access rights, certificate paths, allowed student email domains, test inboxes and backup location with the university.

For an existing site or existing data, go to section 10 first. Keep live data and credentials out of Git. Stop each block at its first failure. Record a failed or skipped check explicitly.

```bash
uname -srm
id
df -h /opt /var
command -v git curl openssl node pnpm psql pg_dump pg_restore nginx systemctl
node --version
pnpm --version
psql --version
systemctl list-unit-files 'catarium*'
ss -ltn
```

## 2. Download and verify

Use a clean checkout. Record the commit ID and verify its origin separately. If any checksum fails, investigate before proceeding. The download is public.

```bash
set -eu
git clone --branch main --single-branch https://github.com/martdegarcon/catarium-university.git
cd catarium-university
git rev-parse HEAD
test -z "$(git status --porcelain)"
if command -v sha256sum >/dev/null; then
  sha256sum --check --quiet SHA256SUMS
else
  shasum -a 256 -c --quiet SHA256SUMS
fi
```

## 3. Build as an ordinary deployment user

Use an unused directory on the target server. Run the following from the checkout root. Subsequent shell commands run in `/opt/catarium/releases/initial`. Return to this directory when starting a new session.

```bash
set -eu
umask 022
release=/opt/catarium/releases/initial
test ! -e "$release" && test ! -L "$release" || exit 1
sudo install -d -m 0755 /opt/catarium/releases
sudo install -d -m 0755 -o "$(id -un)" -g "$(id -gn)" "$release"
git checkout-index -a --prefix="$release/"
cd "$release"
sha256sum --check --quiet SHA256SUMS
export NEXT_TELEMETRY_DISABLED=1
pnpm install --frozen-lockfile --ignore-scripts
node scripts/check-config.mjs
export JITI_ALIAS="$(node -p 'JSON.stringify({"@": process.cwd()})')"
pnpm exec jiti scripts/check-locales.ts
pnpm exec jiti scripts/check-gradebook.ts
pnpm build
test -s .next/BUILD_ID
```

## 4. Load the teaching data once

In a secure DBA session in psql, check which database and server you are connected to. The example assumes that both the database and application role are new. Check any existing role with its owner instead of changing it.

```sql
\set ON_ERROR_STOP on
SELECT current_database(), current_user, inet_server_addr(), inet_server_port();
CREATE ROLE catarium_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
\password catarium_app
CREATE DATABASE catarium;
\connect catarium
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
SELECT current_database(), current_user;
SELECT schemaname, tablename FROM pg_tables
 WHERE schemaname NOT IN ('pg_catalog','information_schema');
```

Confirm that the database has no application objects. Use a temporary database owner with role creation and grant privileges. Supply its URL through `SEED_DATABASE_URL` in a private session, a protected one-line `/etc/catarium/installer.url` file with mode 0600, or the hidden prompt. Check TLS trust on remote connections.

```bash
(
  set -eu
  set +x
  if [[ -z "${SEED_DATABASE_URL:-}" ]]; then
    if [[ -r /etc/catarium/installer.url ]]; then
      SEED_DATABASE_URL=$(cat /etc/catarium/installer.url)
    elif [[ -t 0 ]]; then
      read -rsp 'Empty database owner URL ' SEED_DATABASE_URL
      printf '\n'
    fi
  fi
  : "${SEED_DATABASE_URL:?Missing installer URL}"
  export SEED_DATABASE_URL
  node deploy/bootstrap.mjs
  node db/catarium/install.mjs verify
)
```

Expect `verify OK`. In psql on the new database the counts must be **0, 361, 25, 103** before creating any accounts.

```sql
SELECT (SELECT count(*) FROM users) AS accounts,
       (SELECT count(*) FROM politician) AS people,
       (SELECT count(*) FROM campus.companies) AS employers,
       (SELECT count(*) FROM campus.vacancies WHERE opens=1) AS jobs;
```

End the installer session. If loading failed partway through, keep the diagnostic information and investigate before trying a separate empty database.

## 5. Configure the application and email

In an administrative shell inside the release directory, create the service account and a private input file. Do not run these initialization commands over an existing installation.

```bash
set -eu
set +x
umask 077
if ! id catarium >/dev/null 2>&1; then
  useradd --system --user-group --no-create-home --shell /usr/sbin/nologin catarium
fi
install -d -m 0700 /etc/catarium
for path in /etc/catarium/{app,setup}.env; do
  test ! -e "$path" && test ! -L "$path" || exit 1
done
install -m 0600 deploy/production.env.example /etc/catarium/setup.env
```

Edit `/etc/catarium/setup.env` privately. Use one `KEY=value` per line and single quotes around values with spaces or `#`. Replace every placeholder. Never paste passwords, database URLs or links containing tokens into a ticket or chat.

| Setting | Value |
| --- | --- |
| `NEXTAUTH_URL` | Public HTTPS origin matching the certificate, without a page path. |
| `NEXTAUTH_SECRET` | Leave empty for automatic generation on first install. Preserve the original secret when migrating. |
| `DATABASE_URL` | PostgreSQL URL for `catarium_app`. Encode special characters in the password and verify TLS for remote databases. |
| `STUDENT_EMAIL_DOMAINS` | Comma-separated domains. Include each permitted subdomain explicitly. |
| `SMTP_HOST`, `SMTP_PORT` | Mail hostname and port. Use 587 for STARTTLS or 465 for implicit TLS. |
| `SMTP_USER`, `SMTP_PASSWORD` | Supply both credentials or leave both empty for an approved IP relay. |
| `SMTP_FROM` | A sender mailbox authorised by the mail service. |
| `NODE_EXTRA_CA_CERTS` | Optional absolute path to the trusted PEM chain. Also export it before invoking Node.js for manual checks. |
| `NEXT_TELEMETRY_DISABLED` | Use `1`. |
| `CATARIUM_MEDIA_PREVIEW` | Use `1` for additional PDF exercises and the introductory media calendar or `0` to disable them. |

Use a clean environment without installer or operator variables. The generator creates `app.env` exclusively with mode 0600. Skip `--new` for an existing file. Return temporary input files to protected storage after verification.

```bash
set -eu
set +x
node deploy/configure.mjs --new /etc/catarium/setup.env /etc/catarium/app.env
node deploy/configure.mjs --check /etc/catarium/app.env
node --env-file=/etc/catarium/app.env deploy/runtime-check.mjs
node --env-file=/etc/catarium/app.env deploy/check-mail.mjs
node --env-file=/etc/catarium/app.env deploy/preflight.mjs
```

The SMTP check opens a connection and tests TLS and authentication without sending a message. Test actual delivery in section 9. Check the original teaching data before any edits.

```bash
export JITI_ALIAS="$(node -p 'JSON.stringify({"@": process.cwd()})')"
node --env-file=/etc/catarium/app.env node_modules/jiti/lib/jiti-cli.mjs scripts/check-registry.ts
node --env-file=/etc/catarium/app.env node_modules/jiti/lib/jiti-cli.mjs scripts/check-catalog-locales.ts
```

## 6. Start the services

Confirm that ports 3000–3007 are available and the service names are unused. Both service units expect `/usr/bin/node`. If needed, adjust the paths in the deployment copies. The executable must be outside home directories. Run as the server administrator.

```bash
set -eu
test ! -e /opt/catarium/current
test ! -L /opt/catarium/current
ln -s /opt/catarium/releases/initial /opt/catarium/current
install -d -o catarium -g catarium /opt/catarium/current/.next/cache
install -m 0644 deploy/catarium.service deploy/catarium@.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now catarium.service catarium@{3001..3007}.service
for port in {3000..3007}; do
  code=$(curl --retry 10 --retry-delay 1 --retry-connrefused -fsS -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port/api/auth/csrf")
  echo "$port $code"
  test "$code" = 200
done
```

Require eight HTTP 200 responses. Only port 3000 runs the calendar. Check service status, file access and the writable cache on failure.

## 7. Configure HTTPS

Point DNS to the server. Set `HOST` to the domain alone and `CERT` and `KEY` to the absolute certificate chain and private key paths. Check renewal arrangements. The block assumes that Nginx includes `/etc/nginx/conf.d/*.conf` once inside the HTTP context. Preserve other sites.

```bash
set -eu
: "${HOST:?Set DNS name}" "${CERT:?Set certificate path}" "${KEY:?Set key path}"
[[ "$HOST" =~ ^[a-zA-Z0-9.-]+$ ]]
[[ "$CERT" =~ ^/[a-zA-Z0-9._/-]+$ && "$KEY" =~ ^/[a-zA-Z0-9._/-]+$ ]]
test -r "$CERT" && test -r "$KEY" || exit 1
openssl x509 -in "$CERT" -noout -checkend 0
openssl x509 -in "$CERT" -noout -checkhost "$HOST" | grep -F "does match certificate"
target=/etc/nginx/conf.d/catarium.conf
test ! -e "$target" && test ! -L "$target" || exit 1
tmp=$(mktemp)
sed -e "s|catarium[.]university[.]example|$HOST|g" \
    -e "s|/etc/catarium/fullchain.pem|$CERT|g" \
    -e "s|/etc/catarium/privkey.pem|$KEY|g" deploy/nginx.conf > "$tmp"
install -m 0644 "$tmp" "$target"
if nginx -t; then
  systemctl reload nginx
else
  mv "$target" "$target.disabled.$(date +%s)"
  exit 1
fi
```

From outside the host set `SITE` to the HTTPS origin without a trailing slash and check the redirect and all three login pages.

```bash
set -eu
test "$(curl -sS -o /dev/null -w '%{http_code} %{redirect_url}' "http://${SITE#https://}/ru/login")" = "308 $SITE/ru/login"
for lang in ru en zh; do
  test "$(curl -fsS -o /dev/null -w '%{http_code}' "$SITE/$lang/login")" = 200
done
```

## 8. Give staff access

In psql use an individual operator login. Replace the example operator name consistently.

```sql
CREATE ROLE catarium_ops_ivanov LOGIN NOINHERIT;
\password catarium_ops_ivanov
GRANT catarium_operator TO catarium_ops_ivanov;
```

In a private operator session export `NEXTAUTH_URL`, `ACCOUNT_LOCALE=en`, `ADMIN_LOGIN`, `ADMIN_EMAIL`, `TEACHER_LOGIN` and `TEACHER_EMAIL`. Choose distinct logins with 2–20 letters, digits or underscores. Use `OPERATOR_DATABASE_URL`, a private one-line `/etc/catarium/operator.url` or the hidden prompt. Only the directory path should appear in the output.

```bash
(
  set -euC
  set +x
  umask 077
  : "${ADMIN_LOGIN:?}" "${ADMIN_EMAIL:?}" "${TEACHER_LOGIN:?}" "${TEACHER_EMAIL:?}"
  : "${NEXTAUTH_URL:?Set the HTTPS origin}"
  [[ "$NEXTAUTH_URL" == https://* ]]
  if [[ -z "${OPERATOR_DATABASE_URL:-}" ]]; then
    if [[ -r /etc/catarium/operator.url ]]; then
      OPERATOR_DATABASE_URL=$(cat /etc/catarium/operator.url)
    elif [[ -t 0 ]]; then
      read -rsp 'Database operator URL ' OPERATOR_DATABASE_URL
      printf '\n'
    fi
  fi
  : "${OPERATOR_DATABASE_URL:?Missing operator URL}"
  export OPERATOR_DATABASE_URL NEXTAUTH_URL
  LINK_DIR=${LINK_DIR:-$(mktemp -d)}
  test -d "$LINK_DIR" && test -O "$LINK_DIR" && test ! -L "$LINK_DIR" || exit 1
  test "$(stat -c %a "$LINK_DIR")" = 700
  printf 'One-time links directory — %s\n' "$LINK_DIR"
  node deploy/access.mjs admin "$ADMIN_LOGIN" "$ADMIN_EMAIL" > "$LINK_DIR/admin.link"
  node deploy/access.mjs teacher "$TEACHER_LOGIN" "$TEACHER_EMAIL" > "$LINK_DIR/teacher.link"
)
```

Give each owner their own link privately. The initial links expire in 30 minutes and are not emailed automatically. If interrupted, check `node deploy/access.mjs status LOGIN` before retrying. An operator can reissue a link with `node deploy/access.mjs reset LOGIN` redirected to a new private file. Close the operator session. Confirm staff login at `/en/admin` and `/en/study`.

## 9. Verify the first class

1. The teacher creates a test group. Two approved test recipients open their invitation in separate sessions. Preserve the URL fragment. Check delivery, language and sender. Enter the code within 10 minutes and confirm two different variants.
2. Sign out. Enter the test login at `/en/forgot-password`. Check the link in the inbox, HTTPS origin and language. Use it within 30 minutes. Verify successful sign-in with the new password and rejection of the used link. For delivery problems check SMTP permission, relay policy, sender, queue and quarantine.
3. Assign an exercise, inspect each student's sources, submit a PDF, request a revision, submit again and grade. Verify both files and the gradebook. Rule-based tasks use the student's data. The first submission freezes the source version for that work. Teachers review free-form work.
4. On a test group, compare the two news previews before publishing. Preview group events before activating them. Verify student and teacher permissions separately. Student work and user-entered content stay in the original language. Editing workbooks keep source-language fields and identifiers.

## 10. Backup, transfer and recovery

The Next.js application reads PostgreSQL schemas `public` and `campus`. The repository includes seed data. Live groups, accounts, submissions and grades travel in the database backup.

- Configure a private `PGSERVICE` profile, a 0600 `.pgpass` and `BACKUP_DIR`. Schedule `sh deploy/backup.sh` with monitoring. Preserve database roles, the release ID, configuration and keys separately.
- Prepare roles and an empty test database. In an isolated session without `PGSERVICE` verify the target and run `pg_restore --exit-on-error --no-owner --dbname=catarium_restore_test "$DUMP"`. Check both schemas, users, groups, variants, attempts, attachments and grades. Isolate outgoing mail and set `CATARIUM_CALENDAR=off` for the test copy.
- For transfers, skip bootstrap and follow the [upgrade notes](../deploy/upgrades.md) on a copy. Plan a write freeze and a final backup. Preserve the previous release and settings. Check schema compatibility before rolling back. Preserve any new submissions before moving traffic.

For a planned restart with validated settings use the following commands, then repeat the checks in sections 6 and 7.

```bash
systemctl restart catarium.service catarium@{3001..3007}.service
systemctl is-active catarium.service catarium@{3001..3007}.service
```

## 11. Handover

Report the URL, release commit, database checks, service and calendar status, HTTPS results, staff access, message delivery, two variants, gradebook and restore test. Mark each item as passed, failed or untested. List the next step for any missing proof. Keep credentials and one-time links private.
