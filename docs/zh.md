# Catarium · 服务器部署与首次开课

[English](en.md) · [项目主页](../README.md) · [部署助手操作手册](../AGENTS.md)

Catarium 模拟一个虚构国家在 180 天内发生的事件。每个教学班使用统一的日历，每位学生拥有自己的数据版本。名录、新闻、社交媒体、企业和职位之间的数据相互对应。全新安装会导入教学数据，**初始用户数为零**。

## 1. 确认部署方式

以下操作适用于全新的 Linux 服务器环境。需要 Bash、systemd、Nginx、OpenSSL、Git、curl、系统级 Node.js 24、pnpm 10.33.2，以及 PostgreSQL 17 和客户端工具。八个应用进程最多使用 64 个数据库连接，还要为管理操作预留连接。向校方确认目标服务器、操作权限、域名、证书路径、学生邮箱域名、SMTP 出站权限、测试邮箱和备份位置。

如果已有网站或课程数据，请先阅读第 10 节。切勿将生产数据或凭据提交到 Git。执行时按步骤检查结果，任一步骤失败都应暂停该步骤的后续操作，记录失败或跳过的项目。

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

## 2. 下载并校验

仓库可公开下载。请使用干净的目录，记录提交编号，并单独核对代码来源。文件校验失败时请先查明原因。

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

## 3. 构建应用

在目标服务器上使用普通部署账号，在仓库根目录执行以下操作。发布目录必须尚未使用。之后每次打开新终端都要先进入 `/opt/catarium/releases/initial`。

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

## 4. 首次导入教学数据

请数据库管理员在安全的 psql 会话中确认目标服务器和数据库。以下示例假定数据库和应用角色均不存在。如果已有同名角色，请先向负责人核实权限，保留现有密码。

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

确认数据库中没有应用对象。安装时临时使用具备创建角色和授权权限的数据库所有者。可在私密会话中设置 `SEED_DATABASE_URL`，也可以使用权限为 0600 的单行文件 `/etc/catarium/installer.url` 或隐藏输入提示。远程连接需校验证书。

```bash
(
  set -eu
  set +x
  if [[ -z "${SEED_DATABASE_URL:-}" ]]; then
    if [[ -r /etc/catarium/installer.url ]]; then
      SEED_DATABASE_URL=$(cat /etc/catarium/installer.url)
    elif [[ -t 0 ]]; then
      read -rsp '空数据库所有者的连接地址 ' SEED_DATABASE_URL
      printf '\n'
    fi
  fi
  : "${SEED_DATABASE_URL:?Missing installer URL}"
  export SEED_DATABASE_URL
  node deploy/bootstrap.mjs
  node db/catarium/install.mjs verify
)
```

应看到 `verify OK`。创建账号前，在新数据库中执行下列查询，结果应依次为 **0、361、25、103**。

```sql
SELECT (SELECT count(*) FROM users) AS accounts,
       (SELECT count(*) FROM politician) AS people,
       (SELECT count(*) FROM campus.companies) AS employers,
       (SELECT count(*) FROM campus.vacancies WHERE opens=1) AS jobs;
```

结束安装会话。如果导入过程中发生错误，请保留诊断信息，查明原因后再用单独的空数据库重试。

## 5. 配置应用和邮件

在发布目录内以系统管理员身份创建服务账号和私密配置文件。已部署的站点请跳过初始化命令。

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

在受保护的环境中编辑 `/etc/catarium/setup.env`。每行填写一个 `KEY=value`。值中有空格或 `#` 时使用单引号。替换所有示例值。请勿在工单或聊天中发送密码、数据库连接地址或含令牌的链接。

| 变量 | 填写说明 |
| --- | --- |
| `NEXTAUTH_URL` | 与证书匹配的外部 HTTPS 地址，仅填写协议和域名。 |
| `NEXTAUTH_SECRET` | 全新安装时留空，系统会自动生成。迁移时保留原密钥。 |
| `DATABASE_URL` | 使用 `catarium_app` 的 PostgreSQL 连接地址。密码中的特殊字符需进行 URL 编码。远程数据库需校验 TLS。 |
| `STUDENT_EMAIL_DOMAINS` | 用英文逗号分隔允许的邮箱域名。每个子域名单独填写。 |
| `SMTP_HOST`、`SMTP_PORT` | 邮件主机名和端口。STARTTLS 使用 587，直接 TLS 连接使用 465。 |
| `SMTP_USER`、`SMTP_PASSWORD` | 同时填写账号和密码。若校方允许按 IP 中继，则两项均留空。 |
| `SMTP_FROM` | 邮件服务允许使用的发件地址。 |
| `NODE_EXTRA_CA_CERTS` | 使用内部证书机构时填写可信 PEM 证书链的绝对路径。手动验证前也要先导出此变量。 |
| `NEXT_TELEMETRY_DISABLED` | 设为 `1`。 |
| `CATARIUM_MEDIA_PREVIEW` | 设为 `1` 时启用额外 PDF 作业和初期媒体日历，设为 `0` 时关闭。 |

使用干净的环境，清除安装和运维角色的临时变量。生成器只会新建权限为 0600 的 `app.env`。已有该文件时跳过 `--new`。验证后请将临时文件放回安全存储区。

```bash
set -eu
set +x
node deploy/configure.mjs --new /etc/catarium/setup.env /etc/catarium/app.env
node deploy/configure.mjs --check /etc/catarium/app.env
node --env-file=/etc/catarium/app.env deploy/runtime-check.mjs
node --env-file=/etc/catarium/app.env deploy/check-mail.mjs
node --env-file=/etc/catarium/app.env deploy/preflight.mjs
```

SMTP 检查会验证连接、TLS 和身份认证，不会发出邮件。请在第 9 节检查实际投递结果。首次编辑前，验证原始教学数据和语言版本。

```bash
export JITI_ALIAS="$(node -p 'JSON.stringify({"@": process.cwd()})')"
node --env-file=/etc/catarium/app.env node_modules/jiti/lib/jiti-cli.mjs scripts/check-registry.ts
node --env-file=/etc/catarium/app.env node_modules/jiti/lib/jiti-cli.mjs scripts/check-catalog-locales.ts
```

## 6. 启动服务

确认 3000 至 3007 端口和服务名称可用。两个服务文件默认使用 `/usr/bin/node`。如有必要，请在部署副本中修改可执行文件路径。该文件不能位于用户主目录下。以下命令需要系统管理员权限。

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

八个端口都应返回 HTTP 200。仅端口 3000 上的进程负责推进日历。若失败，请检查服务状态、文件访问权限和缓存目录的写入权限。

## 7. 配置 HTTPS

将 DNS 指向服务器。`HOST` 只填域名，`CERT` 和 `KEY` 分别填写证书链和私钥的绝对路径。确认续期方式。下列步骤假定 Nginx 在 HTTP 上下文中仅包含一次 `/etc/nginx/conf.d/*.conf`。请保留其他站点的配置。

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

在外部计算机上将 `SITE` 设为公开的 HTTPS 地址，末尾不加斜杠。检查重定向和三种语言的登录页面。

```bash
set -eu
test "$(curl -sS -o /dev/null -w '%{http_code} %{redirect_url}' "http://${SITE#https://}/ru/login")" = "308 $SITE/ru/login"
for lang in ru en zh; do
  test "$(curl -fsS -o /dev/null -w '%{http_code}' "$SITE/$lang/login")" = 200
done
```

## 8. 创建管理员和教师账号

在 psql 中为操作人员分配个人运维账号。请将示例角色名统一替换为实际名称。

```sql
CREATE ROLE catarium_ops_ivanov LOGIN NOINHERIT;
\password catarium_ops_ivanov
GRANT catarium_operator TO catarium_ops_ivanov;
```

在运维人员的私密会话中导出 `NEXTAUTH_URL`、`ACCOUNT_LOCALE=zh`、`ADMIN_LOGIN`、`ADMIN_EMAIL`、`TEACHER_LOGIN` 和 `TEACHER_EMAIL`。两个登录名必须不同，由 2 至 20 个英文字母、数字或下划线组成。连接信息可通过 `OPERATOR_DATABASE_URL`、受保护的单行文件 `/etc/catarium/operator.url` 或隐藏输入提示提供。屏幕上只应显示目录路径。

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
      read -rsp '运维账号的数据库连接地址 ' OPERATOR_DATABASE_URL
      printf '\n'
    fi
  fi
  : "${OPERATOR_DATABASE_URL:?Missing operator URL}"
  export OPERATOR_DATABASE_URL NEXTAUTH_URL
  LINK_DIR=${LINK_DIR:-$(mktemp -d)}
  test -d "$LINK_DIR" && test -O "$LINK_DIR" && test ! -L "$LINK_DIR" || exit 1
  test "$(stat -c %a "$LINK_DIR")" = 700
  printf '一次性链接目录 — %s\n' "$LINK_DIR"
  node deploy/access.mjs admin "$ADMIN_LOGIN" "$ADMIN_EMAIL" > "$LINK_DIR/admin.link"
  node deploy/access.mjs teacher "$TEACHER_LOGIN" "$TEACHER_EMAIL" > "$LINK_DIR/teacher.link"
)
```

将每个链接通过安全渠道单独交给对应人员。首次设置密码的链接有效期为 30 分钟，系统不会自动发信。操作中断时，请先用 `node deploy/access.mjs status LOGIN` 核对账号状态。运维人员可使用 `node deploy/access.mjs reset LOGIN` 重新生成链接，将输出重定向至新的私密文件。关闭运维会话。在 `/zh/admin` 和 `/zh/study` 检查登录结果。

## 9. 验证首次开课

1. 教师创建测试班级。用两个获准的测试邮箱，在独立浏览器会话中打开邀请链接，保留链接中井号后的内容。检查邮件投递结果、语言和发件人，在 10 分钟内输入验证码。确认两名学生加入同一班级并获得不同版本。
2. 退出登录，在 `/zh/forgot-password` 输入测试账号的登录名。检查收到的邮件、链接域名和语言。在 30 分钟内设置新密码，确认可以登录且旧链接已经失效。若没有收到邮件，请核对 SMTP 权限、中继策略、发件地址、邮件队列和隔离区。
3. 布置作业，核对两名学生各自的数据来源。提交 PDF、退回修改、再次提交并评分，检查两次提交的附件和成绩册。按规则计算的作业采用学生自己的数据，首次提交时会固定该作业的数据版本。开放式作业由教师评阅。
4. 在测试班级中预览两名学生的新闻，再决定是否发布。启动事件前先预览对全班的影响。分别检查教师和学生的权限。学生作业和用户输入的内容保留原文。编辑用的工作簿保留源语言字段和标识符。

## 10. 备份、迁移与恢复

Next.js 应用读取 PostgreSQL 的 `public` 和 `campus` 两个模式。代码库包含初始教学数据。已有班级、账号、作业和成绩需要通过数据库备份迁移。

- 配置专用的 `PGSERVICE`、权限为 0600 的 `.pgpass` 和私密目录 `BACKUP_DIR`。定期运行 `sh deploy/backup.sh` 并监控结果。另行保存数据库角色、提交编号、配置文件和密钥。
- 预先创建相应角色和空的测试数据库。在未设置 `PGSERVICE` 的独立会话中核实目标，再执行 `pg_restore --exit-on-error --no-owner --dbname=catarium_restore_test "$DUMP"`。核对两个模式、用户、班级、数据版本、提交次数、附件和成绩。测试副本应隔离对外邮件，并设置 `CATARIUM_CALENDAR=off`。
- 迁移时跳过初始化，先在副本上按照[升级说明](../deploy/upgrades.md)操作。安排暂停写入的时间，完成最终备份，保留旧版程序和配置。回退前确认数据库兼容性，切换流量前保留新增作业。

验证新设置后，在安排的维护时段执行以下重启命令，再重复第 6、7 节的检查。

```bash
systemctl restart catarium.service catarium@{3001..3007}.service
systemctl is-active catarium.service catarium@{3001..3007}.service
```

## 11. 交付报告

记录站点地址、提交编号、数据库、进程、日历、HTTPS、员工账号、邮件投递、两个学生版本、成绩册和恢复测试结果。每项标明通过、失败或未验证。对尚未验证的项目说明下一步操作。报告中不得包含凭据或一次性链接。
