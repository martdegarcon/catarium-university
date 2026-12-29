import assert from "node:assert/strict";
import { Client } from "pg";
import { createTransport } from "nodemailer";
const e = process.env;
assert(
  Number(process.versions.node.split(".")[0]) >= 24,
  "Node 24 or later required",
);
const origin = new URL(e.NEXTAUTH_URL);
assert(
  origin.protocol === "https:" &&
    origin.pathname === "/" &&
    !origin.username &&
    !origin.password,
  "Set HTTPS public origin",
);
assert(e.NEXTAUTH_SECRET?.length >= 32, "Set NEXTAUTH_SECRET");
assert(
  !e.SEED_DATABASE_URL && !e.OPERATOR_DATABASE_URL,
  "Privileged variables cannot be passed to application",
);
assert(
  e.DATABASE_URL &&
    e.SMTP_HOST &&
    e.SMTP_FROM &&
    (!e.SMTP_USER || e.SMTP_PASSWORD),
  "Configure database and SMTP",
);
assert(
  ![
    e.NEXTAUTH_URL,
    e.SMTP_HOST,
    e.SMTP_FROM,
    e.STUDENT_EMAIL_DOMAINS ?? "",
    e.DATABASE_URL,
  ].some((x) => x.includes(".example") || x.includes("CHANGE_ME")),
  "Replace example configuration",
);
assert(e.STUDENT_EMAIL_DOMAINS?.trim(), "Set university student email domains");
const c = new Client({ connectionString: e.DATABASE_URL });
await c.connect();
try {
  const {
    rows: [r],
  } = await c.query(
    `select current_user='catarium_app' as app,pg_has_role(current_user,'catarium_operator','MEMBER') as operator,has_column_privilege('users','role','UPDATE') admin,(select count(*) from politician)::int n,(select count(*) from campus.editions)::int news,(select count(*) from campus.coverage)::int articles,
(select count(*) from campus.companies_at(180))::int companies,
(select count(*) from campus.results)::int outcomes,
(select count(*) from campus.responses)::int reactions,
(select count(*) from campus.vacancies where opens=1)::int jobs,
has_column_privilege('study_groups','news_day','UPDATE') as calendar,exists(select from users where login in ('teacher_demo','student_demo','demo_admin','demo_student','demo_course')) demo`,
  );
  assert(
    r.app &&
      !r.operator &&
      !r.admin &&
      r.n >= 361 &&
      r.news === 540 &&
      r.articles === 1620 &&
      r.companies >= 25 &&
      r.outcomes === 135 &&
      r.reactions === 270 &&
      r.jobs >= 103 &&
      r.calendar &&
      !r.demo,
    "Check role, dataset and demo accounts",
  );
  await c.query(
    "select revision,choice from campus.controls left join campus.votes using(group_id,day) limit 0",
  );
  assert.equal(
    (await c.query("select count(*)::int n from campus.debate")).rows[0].n,
    90,
  );
  await c.query("select user_id,avatar from user_profiles limit 0");
  await c.query(
    "select challenge,proof,expires_at from registration_codes limit 0",
  );
  await c.query("select session_version,blocked from users limit 0");
  await c.query("select * from homework_templates,auth_limits limit 0");
  await c.query(
    "select * from course_plans,course_plan_events,course_locks limit 0",
  );
  await c.query(
    "select current_input, data_version from homework_release, homework_attempts, group_news_edition, homework_data_edition limit 0",
  );
} finally {
  await c.end();
}
const port = Number(e.SMTP_PORT ?? 587);
const smtp = createTransport({
  host: e.SMTP_HOST,
  port,
  secure: port === 465,
  requireTLS: true,
  auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASSWORD } : undefined,
  connectionTimeout: 8000,
  greetingTimeout: 8000,
  socketTimeout: 15000,
});
await smtp.verify();
console.log("Configuration, DB and SMTP connection verified. No mail sent.");
