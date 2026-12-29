import type { Pool, PoolClient } from "pg";
import { frozenSources } from "./release-data";
import { db } from "./db";
import type { Offer } from "./market";
import { uuid } from "./world-id.mjs";

export const crisisDuration = 7;
export type Crisis = { starts: number; ends: number };
export async function crises(
  group: string | undefined,
  day: number,
  client?: Pool | PoolClient,
): Promise<Crisis[]> {
  if (!group) return [];
  const saved = await frozenSources();
  if (saved)
    return saved.scenarios
      .filter(
        (s) =>
          s.group_id === group &&
          s.scenario === "economic_crisis" &&
          s.starts <= day,
      )
      .map(({ starts, ends }) => ({ starts, ends }));
  client ??= db();
  const installed = (
    await client.query("select to_regclass('public.scenario_crises') installed")
  ).rows[0].installed;
  return (
    await client.query<Crisis>(
      `select starts,ends from ${installed ? "scenario_crises" : "campus.scenarios"} where group_id=$1 and scenario='economic_crisis' and starts<=$2 order by starts`,
      [group, day],
    )
  ).rows;
}
export function crisisAt(periods: readonly Crisis[], day: number) {
  return periods.find((p) => p.starts <= day && day < p.ends);
}

// Suspend one regular listing per employer. Never touch dated contracts.
const suspended = new Set(
  Array.from({ length: 25 }, (_, i) =>
    uuid("job" + i + "-" + (1 + (i % 3)) + "-1"),
  ),
);
// Older snapshots only identify project roles by their opening day.
export function isProject(
  job: Pick<Offer, "opens"> & Partial<Pick<Offer, "employment_type">>,
) {
  return job.employment_type
    ? job.employment_type === "contract"
    : job.opens !== 1;
}
export function availableInCrisis(
  job: Pick<Offer, "id"> & Partial<Pick<Offer, "employment_type">>,
) {
  return job.employment_type === "contract" || !suspended.has(job.id);
}
export function crisisPay<
  T extends Pick<Offer, "opens" | "salary_min" | "salary_max"> &
    Partial<Pick<Offer, "employment_type">>,
>(job: T): T {
  if (isProject(job)) return job;
  return {
    ...job,
    salary_min: Math.round(job.salary_min * 0.95),
    salary_max: Math.round(job.salary_max * 0.95),
  };
}

const dispatches = `
Работодатели Катариума приостанавливают часть найма|На фоне экономического кризиса компании сняли часть объявлений о постоянной работе. По уже объявленным проектным контрактам приём заявок продолжается в прежние сроки.|Catarium employers put some hiring on hold|Companies have withdrawn some permanent jobs amid an economic crisis. Existing project contracts retain their original application deadlines.|卡塔里乌姆企业暂停部分招聘|受经济危机影响，企业撤下部分长期岗位。已发布项目合同的申请截止日期不变。
В объявлениях о постоянной работе пересмотрели оплату|У ряда вакансий изменились обе границы предлагаемой зарплаты. В объявлениях на короткий срок сохранились прежние условия.|Employers revise pay ranges for permanent roles|Both ends of the advertised pay range have changed on a number of listings. Short contracts retain their previous terms.|长期岗位调整薪资区间|部分招聘公告的薪资上下限均有变化，短期合同仍沿用原有条件。
Компании откладывают поиск сотрудников для административных служб|В одних организациях приостановили поиск бухгалтеров, в других отложили набор специалистов по закупкам. Ограничения касаются вакансий с постоянной занятостью.|Companies defer administrative recruitment|Some firms have paused recruitment for accountants while others have put procurement roles on hold. The restrictions apply to permanent positions.|企业推迟行政岗位招聘|部分企业暂停招聘会计，另一些企业暂缓招聘采购人员。限制仅适用于长期岗位。
На островах стало меньше предложений для координаторов смен|Часть предприятий временно сняла объявления о поиске координаторов. Вакансии по той же специальности у других работодателей всё ещё открыты.|Fewer shift coordinator jobs on the islands|Some employers have taken down shift coordinator listings. Other companies are still recruiting for the same role.|岛上轮班协调员岗位减少|部分企业暂时撤下轮班协调员岗位，其他雇主仍在招聘这一职位。
Кризис затронул и верхнюю границу зарплатных предложений|В обновлённых объявлениях о постоянной работе работодатели указывают меньшие суммы даже для опытных кандидатов. Условия действующих работников в этих публикациях не приводятся.|Top offers for permanent roles fall during downturn|Updated listings offer less even at the top of the pay range. They do not disclose the terms of existing employees.|经济低迷期间长期岗位薪资上限下调|更新后的招聘公告显示，即使是薪资区间上限也有所下降。公告未披露在职员工的待遇。
Проектные команды продолжают набор на прежних условиях|Ограничения на постоянный наём пока не затронули краткосрочные договоры. Заявки на такие места принимают по календарю отдельных проектов.|Project teams retain contract terms|Restrictions on permanent hiring have spared short contracts. Applications follow each project’s own timetable.|项目团队维持原有合同条件|长期招聘限制未影响短期合同。申请仍按各项目的时间表进行。
Работодатели готовятся вернуть приостановленные вакансии|Сегодня истекает срок временных ограничений на постоянный наём. Компании готовят к повторной публикации объявления, снятые в начале кризиса.|Employers prepare to reopen paused vacancies|Temporary restrictions on permanent recruitment expire today. Firms are preparing to repost the openings withdrawn at the onset of the downturn.|企业准备恢复暂停招聘的岗位|长期招聘临时限制将于今天到期。企业正准备重新发布危机初期撤下的招聘公告。
`
  .trim()
  .split("\n")
  .map((line) => line.split("|"));
export function crisisCopy(period: Crisis, day: number, lang: string) {
  const k = lang === "zh" ? 2 : lang === "en" ? 1 : 0;
  const row = dispatches[day - period.starts];
  return {
    title: row[k * 2],
    content: row[k * 2 + 1],
    category: ["Экономика", "Economy", "经济"][k],
    tags: [["Рынок труда", "Labour market", "劳动力市场"][k]],
  };
}

// Historical labour bulletins quote the catalogue as it stood on publication day.
export function laborCopy(
  day: number,
  lang: string,
  original: string,
  periods: Crisis[],
) {
  const start = day - ((day - 1) % 4);
  const affected = Boolean(crisisAt(periods, day));
  const prior = start > 1 && Boolean(crisisAt(periods, start - 1));
  if (day <= 4 && process.env.CATARIUM_MEDIA_PREVIEW === "1") {
    const notes = [
      [
        "Компания «АВЕНТА» собирает журналы вахт с восьми платформ. Условия работы на время обследования отдел кадров обещает опубликовать отдельно.",
        "Aventa is collecting watch logs from eight platforms. HR will publish terms for the inspection work separately.",
        "Aventa 正在收集八座平台的值班日志。人事部门将另行公布检测期间的用工条件。",
      ],
      [
        "«АВЕНТА» принимает заявки от инженеров буровой на время обследования платформ. Приём открыт до конца дня 3.",
        "Aventa is seeking drilling engineers for the platform survey. Applications close at the end of day 3.",
        "Aventa 为平台检测招聘钻井工程师，申请截至第3天结束。",
      ],
      [
        "В отделе кадров компании «АВЕНТА» подтвердили, что принимают резюме на выезд в море. Сколько человек выйдет на смену, там пока не уточнили.",
        "Aventa HR confirmed it is accepting applications for offshore work. It has yet to specify the size of the shift.",
        "Aventa 人事部门确认仍在接收出海作业简历，尚未公布当班人数。",
      ],
      [
        "Приём заявок на обследование платформ завершён. «АВЕНТА» не сообщила, сколько договоров подписано.",
        "Applications for the platform survey have closed. Aventa has not disclosed how many contracts were signed.",
        "平台检测岗位申请已经截止。Aventa 尚未公布签约人数。",
      ],
    ];
    return notes[day - 1][lang === "zh" ? 2 : lang === "en" ? 1 : 0];
  }
  if (!affected && !prior) return original;
  const pattern =
    lang === "zh"
      ? /^现有公告(\d+)条，项目开始前为(\d+)条，登记员工(\d+)人。/
      : lang === "en"
        ? /^(\d+) open listings, compared with (\d+) before the project. Registered staff: (\d+)\./
        : /^Активных объявлений — (\d+)\. До начала проекта — (\d+)\. Штат по справочнику — (\d+)\./;
  const match = original.match(pattern);
  if (!match) return original;
  const count = Number(match[1]) - Number(affected),
    before = Number(match[2]) - Number(prior);
  const staff = match[3];
  const text =
    lang === "zh"
      ? `现有公告${count}条，项目开始前为${before}条，登记员工${staff}人。`
      : lang === "en"
        ? `${count} open listings, compared with ${before} before the project. Registered staff: ${staff}.`
        : `Активных объявлений — ${count}. До начала проекта — ${before}. Штат по справочнику — ${staff}.`;
  return (
    text +
    (affected
      ? [
          " На постоянных позициях пересмотрены условия оплаты.",
          " Permanent roles have revised pay ranges.",
          "长期岗位的薪资区间已调整。",
        ][lang === "zh" ? 2 : lang === "en" ? 1 : 0]
      : original.slice(match[0].length))
  );
}
