import { createHash } from "node:crypto";
import { decisionV1 } from "./legislation";
import { offerV1, type Policy } from "./market";

export const economySQL = `select r.story,r.company_id,c.region,c.name,c.employee_count from campus.results r join campus.companies c on c.id=r.company_id where r.language='ru' and r.story in (17,20,22,35,43) and r.day+3<=$1 order by r.story`;
export type Rule = Policy & {
  region: string;
  name: string;
  employee_count: number;
};
// V1: implementation cost is paid by the employer, contract pay in two 30-day instalments.
const plans: Record<
  number,
  [number, number, string, string, string, string, string, string]
> = {
  17: [
    8400,
    3100,
    "Специалист по квотам",
    "Quota coordinator",
    "配额专员",
    "Проверка именных бронирований жителей островов",
    "Verify residents’ ferry reservations",
    "核实岛民实名预订",
  ],
  20: [
    5900,
    3400,
    "Координатор архива",
    "Archive coordinator",
    "档案协调员",
    "Сбор согласий на показ хроники",
    "Collect screening permissions",
    "收集放映许可",
  ],
  22: [
    7500,
    3600,
    "Аналитик эфира",
    "Broadcast analyst",
    "广播分析师",
    "Контроль равного времени партий",
    "Audit airtime by party",
    "审核各党派广播时长",
  ],
  35: [
    12000,
    4100,
    "Полевой эколог",
    "Field ecologist",
    "生态调查员",
    "Мониторинг нерестилищ и сроков расчистки",
    "Monitor spawning sites and clearance dates",
    "监测产卵场和清理时间",
  ],
  43: [
    9200,
    3900,
    "Диспетчер водовода",
    "Water dispatcher",
    "供水调度员",
    "Координация отключений по районам",
    "Coordinate district outages",
    "协调分区停水",
  ],
};
export function economyV1(
  rules: Rule[],
  day: number,
  variant: number,
  lang = "ru",
) {
  const k = lang === "en" ? 1 : lang === "zh" ? 2 : 0;
  return rules.flatMap((r) => {
    const story = r.story,
      opens = story * 4 + 3;
    if (!variant || day < opens || !decisionV1(story, day, variant)?.rate)
      return [];
    const plan = plans[story],
      setup = plan[0],
      salary = plan[1],
      title = String(plan[2 + k]),
      description = String(plan[5 + k]);
    const location =
      r.region === "Риум"
        ? ["Риум", "Rium", "里乌姆"][k]
        : ["Катарий", "Katariy", "卡塔里"][k];
    const created_at = new Date(Date.UTC(2026, 0, opens, 9)).toISOString();
    const job = offerV1(
      {
        id: "ec010000-0000-4000-8000-" + String(story).padStart(12, "0"),
        company_id: r.company_id,
        opens,
        closes: opens + 2,
        salary_min: salary,
        salary_max: salary + 350,
        title,
        description,
        location,
        requirements: [description],
        employment_type: "contract",
        created_at,
        updated_at: created_at,
        policyStory: story,
      },
      variant,
    );
    const close = opens + 3;
    const hired =
      day >= close &&
      createHash("sha256")
        .update("hiring-v1/" + variant + "/" + story)
        .digest()[0] < 192;
    const months = hired ? Math.min(2, 1 + Math.floor((day - close) / 30)) : 0;
    const staff = Number(hired && day < close + 60);
    const payroll = months * job.salary_min;
    const state =
      day < close ? "open" : !hired ? "unfilled" : staff ? "hired" : "ended";
    const label = {
      open: ["Приём заявок", "Applications open", "招聘中"],
      unfilled: ["Конкурс завершён без найма", "Closed without hire", "未录用"],
      hired: ["Сотрудник принят на 60 дней", "Hired for 60 days", "已录用60天"],
      ended: ["Срок договора истёк", "Contract ended", "合同到期"],
    }[state][k];
    return [
      {
        ...r,
        job,
        setup,
        payroll,
        staff,
        state,
        label,
        cost: setup + payroll,
        close,
      },
    ];
  });
}
export type Effect = ReturnType<typeof economyV1>[number];
export function accounts(
  e: Effect,
  staff: number,
  pay: number,
  profit: number,
  balance: number,
) {
  return {
    employee_count: staff + e.staff,
    average_salary: e.staff
      ? Math.round((staff * pay + e.job.salary_min) / (staff + 1))
      : pay,
    net_profit: profit - e.cost,
    balance: balance - e.cost,
  };
}
export function adjustCompany<
  T extends {
    employee_count: number;
    average_salary: number;
    net_profit: number;
    balance: number;
  },
>(c: T, e?: Effect) {
  if (!e) return c;
  const { story, job, setup, payroll, label, close, cost, state } = e;
  return {
    ...c,
    ...accounts(e, c.employee_count, c.average_salary, c.net_profit, c.balance),
    implementation: {
      story,
      setup,
      payroll,
      label,
      close,
      cost,
      title: job.title,
      opens: job.opens,
      listing: state === "open" ? job.id : null,
    },
  };
}

// V1 temporary vacancies run on days 4n+3 through 4n+5. None belongs to
// the employer featured in those dispatches. Update the two aggregate desks.
export function revisedText(
  text: string,
  desk: number,
  province: string,
  effects: Effect[],
) {
  const extra = effects.filter(
    (e) =>
      e.state === "open" &&
      (desk === 1 || [e.region, e.job.location].includes(province)),
  ).length;
  if (!extra || !desk) return text;
  // The business desk uses different wording for its headline and first sentence.
  // Restrict replacements to the listing count so later evidence cannot be changed.
  const pattern =
    desk === 1
      ? /( объявлений из | из | of |占全国|全国共)(\d+)(?= объявлений страны| по стране| national listings|条招聘公告|条，项目启动前)/
      : /(открыто объявлений — | has |共有)(\d+)(?=\.| listings|条招聘公告)/;
  return text.replace(
    pattern,
    (_, part, count) => part + (Number(count) + extra),
  );
}

// Additional reporting is published only when the result is public.
export function hiringReport(
  day: number,
  desk: number,
  effects: Effect[],
  lang = "ru",
  readerCompany?: (e: Effect) => string,
) {
  if (!desk) return "";
  const k = lang === "en" ? 1 : lang === "zh" ? 2 : 0;
  const questions: Record<number, string[]> = {
    17: [
      "Жители просят показать, сколько мест на паромах досталось островитянам.",
      "Residents ask how many ferry seats actually went to islanders.",
      "居民询问岛民实际获得了多少渡轮座位。",
    ],
    20: [
      "Семьи портовиков просят разъяснить, как отозвать согласие на показ.",
      "Port families want to know how to withdraw screening consent.",
      "港口工人家庭希望了解如何撤回放映许可。",
    ],
    22: [
      "Слушатели хотят сравнить фактическое эфирное время всех пяти партий.",
      "Listeners ask to compare the actual airtime of all five parties.",
      "听众希望比较五个政党的实际播出时长。",
    ],
    35: [
      "Фермеры просят сообщить сроки возобновления расчистки каналов.",
      "Farmers ask when canal clearing will resume.",
      "农户询问何时恢复水渠清理。",
    ],
    43: [
      "Жители хотят видеть график отключений для каждого дома.",
      "Residents ask for outage schedules for each building.",
      "居民希望看到每栋房屋的停水时间表。",
    ],
  };
  return effects
    .filter((e) => e.close === day)
    .map((e) => {
      const angle =
        desk === 1
          ? [
              `Компания уже потратила ${e.cost} KAT, из них ${e.payroll} KAT на оплату труда. Оценить окупаемость пока нельзя.`,
              `The company has spent ${e.cost} KAT, including ${e.payroll} KAT in pay. Returns remain unknown.`,
              `公司已支出${e.cost} KAT，其中工资为${e.payroll} KAT。投资回报尚不明确。`,
            ][k]
          : questions[e.story][k];
      if (readerCompany && desk === 2)
        return "\n\n" + readerCompany(e) + " · " + angle;
      if (readerCompany)
        return (
          "\n\n" +
          [
            "Итоги набора в компании «" +
              readerCompany(e) +
              "». " +
              e.label +
              ". Общие расходы составили " +
              e.cost +
              " KAT.",
            readerCompany(e) +
              " · " +
              e.label +
              ". Total recruitment and staffing costs reached " +
              e.cost +
              " KAT.",
            readerCompany(e) +
              " · " +
              e.label +
              "。招聘及人力总支出为" +
              e.cost +
              " KAT。",
          ][k]
        );
      return (
        "\n\n" +
        [
          ["Итоги конкурса", "Recruitment update", "招聘结果"][k],
          e.name,
          e.job.title,
          e.label,
        ].join(" · ") +
        ". " +
        angle
      );
    })
    .join("");
}
