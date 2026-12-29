import { seedCourse } from "./course-seed.mjs";
import { installMedia, installDebates } from "./media.mjs";
import { Client } from "pg";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { uuid } from "../lib/server/world-id.mjs";
const ministries = JSON.parse(
  readFileSync("db/catarium/source.json", "utf8"),
).ministries;
const languages = ["ru", "en", "zh"];
const date = (day) => new Date(Date.UTC(2026, 0, day, 9)).toISOString();
const local = (field, values) =>
  Object.fromEntries([
    [field, values[0]],
    ...languages.map((l, i) => [field + "_" + l, values[i]]),
  ]);
// Name, transliteration, workforce, foundation year, monthly pay, region, ministry, sector, occupation, first and second projects.
import { catalog } from "../lib/server/company-catalog.mjs";
const companies = [],
  vacancies = [],
  news = [];
for (const [i, row] of catalog.entries()) {
  const [name, en, count, year, pay, side, ministry, sector, job] = row;
  const region = (+side ? "Риум/Rium/里乌姆" : "Катарий/Katariy/卡塔里").split(
    "/",
  );
  const names = [name, en, en],
    sectors = sector.split("/"),
    staff = +count,
    salary = +pay;
  const id = uuid("company" + i),
    created_at = date(1);
  const descriptions = sectors.map((s, k) =>
    [
      s,
      region[k],
      ...(i === 0
        ? ["Государственная компания/State enterprise/国有企业".split("/")[k]]
        : []),
      ["Учебная модель", "Teaching model", "教学模型"][k],
    ].join(" · "),
  );
  companies.push({
    id,
    ...local("name", names),
    ...local("description", descriptions),
    sector: sectors[0],
    region: region[0],
    thesis: i < 9,
    employee_count: staff,
    founded_year: +year,
    average_salary: salary,
    authorized_capital: salary * staff * (3 + (i % 9)),
    net_profit: salary * staff * ((i % 7) - 1),
    balance: salary * staff * (15 + (i % 11)),
    created_at,
    updated_at: created_at,
  });
  const jobs = [
    job,
    "Бухгалтер/Accountant/会计",
    "Специалист по закупкам/Procurement specialist/采购专员",
    "Координатор смены/Shift coordinator/班次协调员",
    "Аналитик данных/Data analyst/数据分析师",
  ];
  const tasks = [
    "Профильная работа/Field operations/专业工作",
    "Сверка платежей/Payment reconciliation/核对付款",
    "Сравнение предложений поставщиков/Supplier bid analysis/分析供应商报价",
    "Планирование графика смен/Shift scheduling/排班",
    "Анализ показателей подразделений/Team performance analysis/部门绩效分析",
  ];
  function addJob(j, opens = 1, closes = 180, project) {
    const titles = jobs[j].split("/"),
      work = tasks[j].split("/");
    const requirements = work.map((w, k) => [
      w,
      ["Профильное образование", "Relevant qualification", "相关专业学历"][k],
    ]);
    const amount = Math.round(salary * [1.2, 0.95, 0.9, 0.85, 1.05][j]);
    vacancies.push({
      id: uuid("job" + i + "-" + j + "-" + opens),
      company_id: id,
      ...local(
        "title",
        titles.map((t, k) => (project ? t + " · " + project[k] : t)),
      ),
      ...local("location", region),
      ...local(
        "description",
        work.map((w, k) =>
          [names[k], sectors[k], w, project?.[k]].filter(Boolean).join(" · "),
        ),
      ),
      requirements: requirements[0],
      requirements_en: requirements[1],
      requirements_zh: requirements[2],
      salary_min: amount - 200,
      salary_max: amount + 250,
      employment_type: project
        ? "contract"
        : ["full-time", "hybrid", "full-time", "full-time", "part-time"][j],
      created_at: date(opens),
      updated_at: date(opens),
      opens,
      closes,
    });
  }
  for (let j = 0; j < (i < 3 ? 5 : 4); j++) addJob(j);
  for (const [round, p] of row.slice(9).entries()) {
    const project = p.split("/"),
      story = i + 25 * round + 1,
      start = 4 * story - 3;
    const ads = 1 + ((story - 1) % 3);
    for (let j = 0; j < ads; j++)
      addJob([0, 2, 3][j], start + 1, start + 2, project);
    for (let phase = 0; phase < 4; phase++) {
      const day = start + phase;
      for (const [k, language] of languages.entries()) {
        const n = names[k],
          t = project[k],
          base = i < 3 ? 5 : 4,
          total = base + ([1, 2].includes(phase) ? ads : 0);
        const outlet = [
          "Островной вестник/Island Gazette/岛屿公报",
          "Деловой Итугум/Itugum Business/伊图古姆商报",
          "Голос провинций/Provincial Voice/地方之声",
        ][(story + phase) % 3].split("/")[k];
        const author = [
          "Мира Соль/Mira Sol/米拉·索尔",
          "Лео Вейр/Leo Veir/利奥·韦尔",
          "Лина Рей/Lina Rey/莉娜·雷",
        ][(story + phase) % 3].split("/")[k];
        const title = [
          [
            n + " представляет проект «" + t + "»",
            n + " presents “" + t + "”",
            n + "公布《" + t + "》项目",
          ],
          [
            t + " — " + n + " открывает набор",
            t + " — " + n + " starts recruiting",
            t + "： " + n + "开始招聘",
          ],
          [
            "Как считать рабочие места в проекте «" + t + "»",
            "Counting jobs in “" + t + "”",
            "如何统计《" + t + "》的岗位",
          ],
          [
            n + " завершает приём заявок по проекту «" + t + "»",
            n + " closes applications for “" + t + "”",
            n + "结束《" + t + "》项目申请",
          ],
        ][phase][k];
        const content = [
          [
            region[k] +
              ". Компания «" +
              n +
              "» объявила о подготовке проекта «" +
              t +
              "». Численность по реестру — " +
              staff +
              ". Сейчас у работодателя открыто объявлений — " +
              base +
              ". Условия проектных контрактов опубликуют отдельно.",
            n +
              " plans “" +
              t +
              "” in " +
              region[k] +
              ". The register lists " +
              staff +
              " employees and " +
              base +
              " open listings. Contract terms will follow.",
            n +
              "计划在" +
              region[k] +
              "开展《" +
              t +
              "》项目。登记员工" +
              staff +
              "人，现有招聘公告" +
              base +
              "条。合同条款将另行公布。",
          ],
          [
            "«" +
              n +
              "» ищет специалистов для проекта «" +
              t +
              "». Число новых объявлений — " +
              ads +
              ". Среди них есть позиция «" +
              job.split("/")[k] +
              "». Заявки принимают до конца дня " +
              (start + 2) +
              ".",
            n +
              " has posted " +
              ads +
              " listings for “" +
              t +
              "”, including " +
              job.split("/")[k] +
              ". Applications close at the end of day " +
              (start + 2) +
              ".",
            n +
              "为《" +
              t +
              "》发布了" +
              ads +
              "条招聘公告，包括" +
              job.split("/")[k] +
              "。申请截至第" +
              (start + 2) +
              "天结束。",
          ],
          [
            "Ведомство просит отделять заявки работодателя от подписанных договоров. У «" +
              n +
              "» сейчас " +
              total +
              " объявлений, из них по проекту — " +
              ads +
              ". Данных о заключённых контрактах пока нет.",
            "The ministry distinguishes listings from signed contracts. Of " +
              total +
              " listings at " +
              n +
              ", " +
              ads +
              " concern this project. Contract figures are pending.",
            "主管部门提醒，招聘公告与已签合同应分别统计。" +
              n +
              "的" +
              total +
              "条公告中有" +
              ads +
              "条涉及本项目。签约数据尚未公布。",
          ],
          [
            "Проектные объявления «" +
              n +
              "» сняты по окончании срока подачи. В реестре по-прежнему " +
              staff +
              " сотрудников. Компания не уточнила, сколько кандидатов приняли на работу.",
            n +
              " removed the project listings at the deadline. The register still shows " +
              staff +
              " employees. Hiring figures were not disclosed.",
            n +
              "已按期撤下项目公告。登记员工仍为" +
              staff +
              "人，实际录用人数未公布。",
          ],
        ][phase][k];
        const category = [
          ["Экономика", "Economy", "经济"],
          ["Общество", "Society", "社会"],
          ["Политика", "Politics", "政治"],
          ["Технологии", "Technology", "技术"],
          ["Культура", "Culture", "文化"],
        ][
          phase === 0
            ? +ministry === 2
              ? 4
              : [5, 7].includes(+ministry)
                ? 3
                : 0
            : phase % 3
        ][k];
        news.push({
          id: day,
          story,
          language,
          company_id: id,
          ministry_name: ministries[+ministry][0],
          outlet,
          author,
          title,
          content,
          category,
          tags: [n, region[k], sectors[k]],
          reading_time: ["1 мин", "1 min", "1 分钟"][k],
          published_at: date(day).slice(0, 10),
          created_at: date(day),
          updated_at: date(day),
          image_url: "/image/" + ((i % 24) + 1) + ".png",
          labor_id: uuid("report" + day),
          labor_title:
            n +
            " · " +
            t +
            " · " +
            ["день ", "day ", "第"][k] +
            day +
            (k === 2 ? "天" : ""),
          labor_content:
            [
              "Активных объявлений — " +
                total +
                ". До начала проекта — " +
                base +
                ". Штат по справочнику — " +
                staff +
                ".",
              total +
                " open listings, compared with " +
                base +
                " before the project. Registered staff: " +
                staff +
                ".",
              "现有公告" +
                total +
                "条，项目开始前为" +
                base +
                "条，登记员工" +
                staff +
                "人。",
            ][k] +
            " " +
            content,
        });
      }
    }
  }
}
assert.equal(companies.length, 25);
assert.equal(vacancies.filter((v) => v.opens === 1).length, 103);
assert.equal(news.length, 540);
assert.equal(new Set(news.map((n) => n.id + n.language)).size, 540);
for (const n of news)
  assert(
    n.title &&
      n.content &&
      n.ministry_name &&
      !JSON.stringify(n).includes("undefined"),
  );
assert(
  process.env.SEED_DATABASE_URL,
  "Set SEED_DATABASE_URL for the database owner",
);
const c = new Client({ connectionString: process.env.SEED_DATABASE_URL });
await c.connect();
try {
  await c.query("begin");
  await c.query(readFileSync("db/006_world.sql", "utf8"));
  for (const [table, items] of Object.entries({ companies, vacancies, news })) {
    const result = await c.query(
      "insert into campus." +
        table +
        " select * from json_populate_recordset(null::campus." +
        table +
        ",$1::json) on conflict do nothing",
      [JSON.stringify(items)],
    );
    console.log(table, result.rowCount);
    assert.equal(
      (await c.query("select count(*)::int as n from campus." + table)).rows[0]
        .n,
      items.length,
    );
  }
  assert.equal(
    (
      await c.query(
        "select count(distinct m.uuid)::int n from campus.news n join ministry m on m.name=n.ministry_name",
      )
    ).rows[0].n,
    8,
  );
  await installMedia(c, news, companies, vacancies);
  await c.query(readFileSync("db/008_effects.sql", "utf8"));
  assert.equal(
    (await c.query("select count(*)::int n from campus.results")).rows[0].n,
    135,
  );
  assert.equal(
    (
      await c.query(
        "select count(*)::int n from campus.responses r join political_party p on p.name=r.party",
      )
    ).rows[0].n,
    270,
  );
  await installDebates(c);
  await c.query(readFileSync("db/009_events.sql", "utf8"));
  await c.query(readFileSync("db/010_personnel.sql", "utf8"));
  await c.query(readFileSync("db/011_evidence.sql", "utf8"));
  await c.query(readFileSync("db/012_curriculum.sql", "utf8"));
  await c.query(readFileSync("db/015_homework_files.sql", "utf8"));
  await c.query(readFileSync("db/016_portal.sql", "utf8"));
  await c.query(readFileSync("db/017_scenarios.sql", "utf8"));
  await c.query(readFileSync("db/018_registration.sql", "utf8"));
  await c.query(readFileSync("db/019_group_links.sql", "utf8"));
  await c.query(readFileSync("db/020_homework_release.sql", "utf8"));
  await c.query(readFileSync("db/021_homework_upload.sql", "utf8"));
  await c.query(readFileSync("db/022_variant_rules.sql", "utf8"));
  await c.query(readFileSync("db/023_release_snapshot.sql", "utf8"));
  await c.query(readFileSync("db/024_homework_decisions.sql", "utf8"));
  await c.query(readFileSync("db/025_course_revision.sql", "utf8"));
  await seedCourse(c);
  await c.query(readFileSync("db/026_course_commands.sql", "utf8"));
  await c.query(readFileSync("db/027_course_exchange.sql", "utf8"));
  await c.query(readFileSync("db/028_course_publication.sql", "utf8"));
  await c.query(readFileSync("db/029_scenario_templates.sql", "utf8"));
  await c.query(readFileSync("db/030_catalog.sql", "utf8"));
  await c.query(readFileSync("db/031_scenario_periods.sql", "utf8"));
  await c.query(readFileSync("db/032_catalog_add.sql", "utf8"));
  await c.query(readFileSync("db/033_catalog_extensions.sql", "utf8"));
  await c.query(readFileSync("db/034_group_news.sql", "utf8"));
  await c.query(readFileSync("db/035_assignment_refresh.sql", "utf8"));
  await c.query("commit");
} finally {
  await c.end();
}
