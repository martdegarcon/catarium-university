import { Client } from "pg";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
assert(process.env.DATABASE_URL);
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("begin read only");
  const { rows: companies } = await c.query("select * from campus.companies");
  const { rows: jobs } = await c.query("select * from campus.vacancies");
  const { rows: news } = await c.query(
    "select * from campus.news order by id,language",
  );
  const { rows: editions } = await c.query(
    "select * from campus.editions order by id,language",
  );
  assert.equal(editions.length, 540);
  for (const event of editions) {
    const versions = event.coverage;
    assert.deepEqual(
      versions.map((v) => v.desk),
      [0, 1, 2],
    );
    for (const key of ["title", "outlet", "author", "focus", "content"])
      assert.equal(new Set(versions.map((v) => v[key])).size, 3);
    assert.equal(event.title, versions[0].title);
    assert(event.question && event.evidence);
    for (const v of versions) assert(v.content.includes(event.evidence));
    const jobsToday = jobs.filter(
      (j) => j.opens <= event.id && event.id <= j.closes,
    );
    const companyJobs = jobsToday.filter(
      (j) => j.company_id === event.company_id,
    );
    assert(versions[1].content.includes(String(companyJobs.length)));
    assert(versions[1].content.includes(String(jobsToday.length)));
    const regional = jobsToday.filter(
      (j) => j["location_" + event.language] === event.tags[1],
    );
    assert(versions[2].content.includes(String(regional.length)));
  }
  console.log("PASS 180 events × 3 languages × 3 outlets");
  const { rows: outcomes } = await c.query(
    "select * from campus.results where language='ru' order by day",
  );
  assert.equal(outcomes.length, 45);
  const { rows: positions } = await c.query(
    "select * from campus.responses order by language,day",
  );
  assert.equal(positions.length, 270);
  for (const language of ["ru", "en", "zh"]) {
    const days = editions.filter((n) => n.language === language);
    assert.equal(new Set(days.map((n) => n.question)).size, 45);
    assert.equal(new Set(days.map((n) => n.evidence)).size, 180);
    assert.equal(
      new Set(
        positions
          .filter((p) => p.language === language)
          .map((p) => p.statement),
      ).size,
      90,
    );
    for (const outcome of outcomes) {
      const reactions = positions.filter(
        (r) => r.story === outcome.story && r.language === language,
      );
      assert.deepEqual(
        reactions.map((r) => r.day),
        [outcome.day - 1, outcome.day],
      );
      assert.notEqual(reactions[0].party, reactions[1].party);
      assert.equal(outcome.day, outcome.story * 4);
    }
  }
  const { rows: snapshots } = await c.query(
    "select d.day,f.id,f.employee_count,f.average_salary,f.net_profit,f.balance from generate_series(1,180) as d(day) cross join lateral campus.companies_at(d.day) f",
  );
  assert.equal(snapshots.length, 4500);
  for (const f of snapshots) {
    const base = companies.find((x) => x.id === f.id);
    const applied = outcomes.filter(
      (x) => x.company_id === f.id && x.day <= f.day,
    );
    const profit = applied.reduce((a, x) => a + x.profit_delta, 0);
    assert.equal(f.employee_count, base.employee_count);
    assert.equal(
      +f.average_salary,
      +base.average_salary + applied.reduce((a, x) => a + x.pay_delta, 0),
    );
    assert.equal(+f.net_profit, +base.net_profit + profit);
    assert.equal(+f.balance, +base.balance + profit);
  }
  console.log(
    "PASS 4500 company states, 45 outcomes and 90 party reactions per language",
  );
  assert.equal(companies.length, 25);
  assert.deepEqual(
    Object.fromEntries(
      companies.filter((x) => x.thesis).map((x) => [x.name, x.employee_count]),
    ),
    {
      АВЕНТА: 1865,
      РУВЕР: 1159,
      ТЕФОС: 1536,
      КАТСТРОЙ: 1058,
      ГАРСОН: 937,
      РИУТРАНС: 752,
      РИУФАРМ: 977,
      ТЕЛАНТО: 421,
      ТУРИУМ: 429,
    },
  );
  assert.equal(news.length, 540);
  assert.equal(jobs.filter((j) => j.opens === 1).length, 103);
  assert.equal(jobs.length, 193);
  for (const job of jobs) {
    assert(
      Number(job.salary_min) > 0 &&
        Number(job.salary_min) <= Number(job.salary_max),
    );
    for (const l of ["ru", "en", "zh"])
      assert(
        job["title_" + l] && job["location_" + l] && job["description_" + l],
      );
  }
  for (let day = 1; day <= 180; day++) {
    const editions = news.filter((n) => n.id === day);
    assert.deepEqual(editions.map((n) => n.language).sort(), [
      "en",
      "ru",
      "zh",
    ]);
    for (const key of ["story", "labor_id", "company_id", "ministry_name"])
      assert.equal(new Set(editions.map((n) => n[key])).size, 1);
    const event = editions[0];
    assert.equal(event.story, Math.ceil(day / 4));
    const atCompany = jobs.filter((j) => j.company_id === event.company_id);
    const active = atCompany.filter((j) => j.opens <= day && j.closes >= day);
    const extra = active.length - atCompany.filter((j) => j.opens === 1).length;
    assert.equal(
      extra,
      [2, 3].includes(day % 4) ? 1 + ((event.story - 1) % 3) : 0,
    );
    for (const n of editions) {
      assert(existsSync("public" + n.image_url));
      assert(n.labor_content.includes(n.content));
      assert(n.labor_content.includes(String(active.length)));
      assert(n.author && n.outlet && n.title && n.content && n.labor_title);
    }
  }
  const {
    rows: [stats],
  } = await c.query(
    `select count(*)::int total,count(distinct name)::int names,count(distinct avatar_path)::int photos,count(*) filter(where gender_uuid is null or birthday is null)::int incomplete from politician`,
  );
  const portraits = (await c.query("select avatar_path from politician")).rows;
  const hashes = new Set(
    portraits.map(({ avatar_path }) => {
      assert(/^\/portraits\/[a-z0-9-]+\.(jpg|webp)$/i.test(avatar_path));
      return createHash("sha256")
        .update(readFileSync("public" + avatar_path))
        .digest("hex");
    }),
  );
  console.log(stats, hashes.size, "distinct portrait files");
  assert.equal(hashes.size, 361);
  assert.equal(stats.total, 361);
  assert.equal(stats.names, 361);
  assert.equal(stats.photos, 361);
  assert.equal(stats.incomplete, 0);
  console.log(
    "PASS 25 companies, 193 postings, 180 days × 3 languages, 361 profiles",
  );
} finally {
  await c.end();
}
