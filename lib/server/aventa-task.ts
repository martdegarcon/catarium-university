import type { Spec } from "./tasks";
import type { Country } from "./politics-snapshot";
import type { Publication } from "./proceedings";
import { speakers } from "./profile-links";
import { rows } from "./api";
import { marketSnapshot } from "./labor";
import { account, aventaId, quoteV1 } from "./aventa";
import { courseDate, calendarLabel } from "../course-calendar";
import { publicComment } from "./public-comments";

export const aventaTask = "aventa-v1";
const tr = (lang: string) => (ru: string, en: string, zh: string) =>
  lang === "zh" ? zh : lang === "en" ? en : ru;
const dates = (lang: string, start?: string) => (day: number) =>
  start
    ? calendarLabel(courseDate(start, day), lang)
    : tr(lang)("день ", "day ", "第") + day + (lang === "zh" ? "天" : "");
export function aventaSpec(lang: string, start?: string): Spec {
  const t = tr(lang),
    d = dates(lang, start);
  const span = d(1) + " — " + d(4);
  const field = (label: string, digits = 0) => ({ label, digits });
  return {
    id: aventaTask,
    worldDay: 6,
    title: t(
      "«АВЕНТА» собирает новую бригаду?",
      "Is Aventa putting together a new crew?",
      "Aventa 正在组建新班组吗？",
    ),
    prompt: [
      t(
        "Подготовьте заключение для редакции. Период проверки платформ",
        "Prepare a brief for the newsroom. Survey period",
        "请为编辑部撰写调查简报。平台检测期",
      ) +
        " · " +
        span +
        ".",
      t(
        "1. Публикации. Восстановите ход проверки. Откуда появилась версия о новой бригаде? Сопоставьте два публичных утверждения с независимыми свидетельствами. Какие данные нужны для проверки показаний приборов?",
        "1. Reporting. Reconstruct the inspection. Trace the new crew claim and check two public statements against independent evidence. What would you need to verify the readings?",
        "1. 报道。还原检测经过，追溯组建新班组的说法。用独立证据核实两项公开说法。核验仪表读数还缺什么资料？",
      ),
      t(
        "2. Рынок труда. Для каждой даты определите место компании по числу объявлений и долю на всём рынке Катариума. Сравните условия двух предложений инженеру буровой на вторую дату. Проверьте по отчётности версию о росте штата. Какие ещё объяснения возможны?",
        "2. Hiring. Rank the employer and calculate its share of all open listings in Catarium on each date. Compare terms for drilling engineers on the second date. Check the growth claim against company records and consider other explanations.",
        "2. 招聘。逐日计算该公司在卡塔里乌姆全部在招公告中的占比及排名。比较第二天两个钻井工程师岗位的条件。结合公司报表判断员工人数是否增长，并提出其他解释。",
      ),
      t(
        "3. Политика. Кто выступил, от каких партий и в каком качестве? Сравните численность партий на дату обсуждения. Сопоставьте предложения с записью заседания. Что решили и что осталось открытым?",
        "3. Politics. Identify the speakers, their parties and the capacities in which they spoke. Compare party membership at the time. Check the proposals against the minutes. What did the meeting decide and what remains open?",
        "3. 政治。谁以何种身份发言？比较当时两位发言人所属政党的在册人数。核对提议和会议记录，哪些事项已决定，哪些仍未定？",
      ),
      t(
        "4. Государственное финансирование. Как изменился финансовый результат за период? Сравните расходы с прошлым обследованием. Оцените заявку по исходному маршруту и с учётом сообщения диспетчера. Сколько и из какого источника вы рекомендуете оплатить? Обоснуйте срочность и сумму отдельно.",
        "4. State funding. How did net profit change? Compare costs with the previous survey. Assess the application under the original itinerary and then with the dispatch update. Recommend an amount and a payer. Justify urgency and funding separately.",
        "4. 财政拨款。期间净利润有何变化？与上次检测比较费用。分别按原航线和调度更新评估拨款申请。建议由谁支付多少？分别说明紧迫性和金额依据。",
      ) +
        " " +
        t("Сведения по", "Information through", "资料截至") +
        " " +
        d(6) +
        ".",
      t(
        "Сдайте один PDF-отчёт с таблицей наблюдений, одной визуализацией и датированными ссылками. Разделите факты, предположения и недостающие сведения. Доли округлите до сотых. Если предложения нет, укажите н/д.",
        "Submit one PDF report with an observations table, one visualisation and dated sources. Distinguish facts, hypotheses and evidence gaps. Round percentages to two decimals. Enter N/A for a missing offer.",
        "请提交一份 PDF 报告，包含观察表、一幅自选图表和注明日期的来源链接。区分事实、推测及缺失的信息。百分比保留两位小数，缺失的岗位填 N/A。",
      ),
    ]
      .join("\n\n")
      .replace(/г\.\./g, "г."),
    fields: [
      ...[1, 2, 3, 4].map((day) =>
        field(
          t("Доля объявлений, %", "Share of listings, %", "招聘公告占比，%") +
            " · " +
            d(day),
          2,
        ),
      ),
      field(
        t(
          "Инженер · середина постоянной вилки, KAT",
          "Engineer · permanent pay midpoint, KAT",
          "工程师 · 长期岗位薪资中点，KAT",
        ),
        2,
      ),
      field(
        t(
          "Инженер · середина проектной вилки, KAT",
          "Engineer · contract pay midpoint, KAT",
          "工程师 · 项目岗位薪资中点，KAT",
        ),
        2,
      ),
      ...[3, 4].map((day) =>
        field(
          t(
            "Участников партии выступавшего",
            "Speaker’s party membership",
            "发言人所属政党人数",
          ) +
            " · " +
            d(day),
        ),
      ),
      field(
        t(
          "Изменение чистой прибыли, KAT",
          "Change in net profit, KAT",
          "净利润变化，KAT",
        ),
      ),
      field(
        t(
          "Стоимость по исходному плану, KAT",
          "Original plan cost, KAT",
          "原计划总费用，KAT",
        ),
      ),
      field(
        t(
          "Стоимость по уточнённому маршруту, KAT",
          "Revised itinerary cost, KAT",
          "调整后航线总费用，KAT",
        ),
      ),
      field(
        t(
          "Остаток собственных средств после оплаты уточнённого маршрута, KAT (дефицит со знаком минус)",
          "Own funds remaining after the revised trip, KAT (negative for a shortfall)",
          "调整后自有资金结余，KAT（缺口填负数）",
        ),
      ),
    ],
  };
}

// Called only after the homework owner and the group assignment were checked.
export async function aventaKey(
  lang: string,
  start: string,
  group: string,
  variant: number,
  country: Country,
  at?: (day: number) => { country: Country; rules: { course: number } },
) {
  const t = tr(lang),
    d = dates(lang, start);
  const expected: (number | string)[] = [],
    facts: string[] = [];
  const ratios: {
    numerator: number;
    denominator: number;
    day: number;
    source: string;
  }[] = [];
  const sources = await Promise.all(
    [1, 2, 3, 4].map(async (day) =>
      (
        await marketSnapshot(
          day,
          variant,
          group,
          lang,
          true,
          at?.(day).rules.course,
        )
      ).vacancies(),
    ),
  );
  for (const [index, items] of sources.entries()) {
    const n = items.filter((j) => j.company_id === aventaId).length;
    ratios.push({
      numerator: n,
      denominator: items.length,
      day: index + 1,
      source: "vacancies",
    });
    expected.push(Math.round((n * 10000) / items.length) / 100);
    facts.push(d(index + 1) + " · " + n + " / " + items.length);
  }
  for (const id of [
    "564bd655-ff33-48f7-8f21-6afcb73fbdf2",
    "db730def-2f4b-4ac9-8005-4b4d2812a5ce",
  ]) {
    const job = sources[1].find((j) => j.id === id);
    if (job)
      ratios[expected.length] = {
        numerator: Number(job.salary_min) + Number(job.salary_max),
        denominator: 2,
        day: 2,
        source: id,
      };
    expected.push(
      job
        ? (Number(job.salary_min) + Number(job.salary_max)) / 2
        : t("н/д", "N/A", "N/A"),
    );
    if (job)
      facts.push(
        id.slice(0, 8) +
          " · " +
          job.salary_min +
          " – " +
          job.salary_max +
          " KAT",
      );
  }
  const publications = (await rows(
    "select * from campus.responses where story=1 and language=$1 order by day",
    [lang],
  )) as Publication[];
  for (const publication of publications) {
    const source = at?.(publication.day).country ?? country;
    const item = speakers(
      source,
      publications.filter((p) => p.day <= publication.day),
      variant,
    )[0];
    expected.push(
      source.people.filter((person) =>
        person.parties.some(
          (p) => p.is_active && p.political_party_uuid === item.partyId,
        ),
      ).length,
    );
    facts.push(
      [
        d(item.day),
        item.speaker?.name,
        item.party === "Зеленый Катариум"
          ? t(item.party, "Green Catarium", "绿色卡塔里乌姆")
          : item.party === "Баланс и перспектива"
            ? t(item.party, "Balance and Perspective", "平衡与前景")
            : item.party,
      ].join(" · "),
    );
  }
  const context = await (
    await import("./release-data")
  ).readingCourse(group, 1);
  const cashLimit = context.Facts.quote.limit;
  const voice = publicComment(1, lang, variant, context);
  if (voice) facts.push(voice.expert + " · " + voice.comment);
  const [a, b] = await Promise.all([account(1), account(4)]);
  const q = quoteV1(variant, context.Facts.quote);
  const cost = q.services + q.vessel;
  expected.push(
    b.net_profit - a.net_profit,
    cost + q.vessel,
    cost,
    cashLimit - cost,
  );
  facts.push(
    t("Чистая прибыль", "Net profit", "净利润") +
      " · " +
      a.net_profit +
      " → " +
      b.net_profit +
      " KAT",
    ...q.work.map((p) => p.rig + " · " + p.fee + " + " + p.allowance + " KAT"),
    "S-17 · " + q.vessel + " KAT",
    "B-05 · " + cashLimit + " KAT",
    "G-05 · " +
      q.requested +
      " KAT · " +
      t("на рассмотрении", "pending", "审核中"),
  );
  return { expected, facts, ratios };
}
