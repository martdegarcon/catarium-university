import type { Pool, PoolClient } from "pg";
import { aventaSpec } from "./aventa-task";
import { introCases } from "./intro";
import { exerciseText } from "./exercise-text";
import { bank, legacyProperty } from "./tasks";
import {
  submissionMode,
  type CatalogSpec,
  type Settings,
} from "../homework-catalog";
type Connection = Pool | PoolClient;

// Pilot dates and conditions are part of the three immutable system versions.
export const cases = [
  {
    id: "country-01",
    archive: "country",
    firstDay: 10,
    lastDay: 10,
    due: "2026-12-28",
    title: [
      "Страна · политика, вузы и экономика",
      "Country · politics, universities and the economy",
      "国家 · 政治、高校与经济",
    ],
    prompt: [
      "По состоянию на 27 декабря определите, какой отечественный вуз чаще всего встречается в образовании действующих сотрудников Министерства энергетики. Сравните долю учившихся в нём среди сотрудников и среди остальных политиков. Учтите каждого человека один раз на вуз, укажите всех лидеров при равенстве. Найдите место и долю «АВЕНТЫ» по месячному финансированию производства, установите роль контрагента. Можно ли по найденным данным связать образование сотрудников ведомства с финансированием компании? Укажите источники в отчёте.",
      "As of 27 December, which domestic university appears most often in the education records of current Ministry of Energy staff? Compare the proportion who studied there among staff and among all other politicians. Count each person once per university and report all ties for first place. Determine Aventa’s rank and share of monthly production funding and identify its partner’s role. Do the data support a link between staff education and the company’s funding? Cite your sources in the report.",
      "截至12月27日，能源部现职人员的教育经历中哪所国内高校出现次数最多？比较该部门人员和其他政治人物中曾就读于该校的比例。每人每校只计一次，并列第一的高校须全部列出。计算 Aventa 在月度生产资金中的排名和占比，说明合作方的作用。现有资料是否支持将该部门人员的教育背景与企业获得的资金联系起来？请在报告中注明来源。",
    ],
    facts: [
      {
        statement: "Доли по вузу и состав сравниваемых групп",
        source: "Реестр политиков и Министерство энергетики",
        explanation:
          "Проверить действующие связи и уникальные пары человека и вуза.",
      },
      {
        statement: "Место и доля финансирования, роль партнёра",
        source: "Производство и связи компаний",
        explanation:
          "Сверить суммы за один месяц и обоснованность вывода о связи с образованием.",
      },
    ],
  },
  {
    id: "media-01",
    archive: "media",
    firstDay: 1,
    lastDay: 4,
    due: "2026-12-29",
    title: ["Новости и блоги", "News and blogs", "新闻与博客"],
    prompt: [
      "Восстановите по материалам 18–21 декабря историю обследования морских платформ. Кто первым в изученных публикациях предположил, что компания собирает новую бригаду? Сопоставьте сообщение с позициями компании, эксперта и политиков. Что подтверждено, что остаётся версией и какое решение приняло заседание? Приведите даты и ссылки.",
      "Reconstruct the offshore platform inspections using material from 18–21 December. Who first suggested in those publications that the company was assembling a new crew? Compare that account with statements by the company, the expert and the politicians. What is confirmed, what remains speculation and what did the meeting decide? Include dates and links.",
      "根据12月18日至21日的资料，还原海上平台检查的经过。在所查阅的报道和帖子中，谁最先提出公司可能正在组建新团队？将该说法与公司、专家及政治人物的表态进行比较。哪些内容已获证实，哪些仍是推测？会议作出了什么决定？请列出日期和链接。",
    ],
    facts: [
      {
        statement: "Первое предположение о бригаде и позиции участников",
        source: "Лента и блоги за дни 1–4",
        explanation:
          "Сопоставить авторов и даты, отделить версии от подтверждённых сведений.",
      },
      {
        statement: "Решение заседания",
        source: "Протокол заседания",
        explanation: "Сверить содержание решения с выводом студента.",
      },
    ],
  },
  {
    id: "labor-01",
    archive: "labor",
    firstDay: 1,
    lastDay: 4,
    due: "2026-12-30",
    title: ["Рынок труда", "Labour market", "劳动力市场"],
    prompt: [
      "За каждую дату 18–21 декабря определите долю «АВЕНТЫ» среди активных объявлений и её место на рынке. Сопоставьте два предложения инженеру буровой 19 декабря по условиям и середине диапазона. Подтверждается ли расширение штата? Покажите динамику и ограничения данных.",
      "For each day from 18 to 21 December, calculate Aventa’s share of active listings and its market rank. Compare the terms and salary range midpoints of the two drilling engineer offers on 19 December. Is there evidence of workforce expansion? Describe the trend and the limits of the data.",
      "逐日计算12月18日至21日 Aventa 的有效招聘信息占比和市场排名。比较12月19日两个钻井工程师岗位的条件和薪资区间中点。现有证据能否证明人员规模扩大？请展示变化趋势并说明数据的局限。",
    ],
    facts: [
      {
        statement: "Доля и место на каждую дату",
        source: "Архив рынка труда за дни 1–4",
        explanation:
          "Сверить число объявлений компании и всего рынка на одну дату.",
      },
      {
        statement: "Условия двух предложений и изменение штата",
        source: "Объявления за день 2 и выписки компании",
        explanation:
          "Сравнить середины диапазонов и обоснованность вывода о найме.",
      },
    ],
  },
] as const;

export async function archiveGaps(c: Connection) {
  const { rows } = await c.query(`select d,
 (select count(distinct language) from campus.editions where id=d and language in ('ru','en','zh'))=3 media,
 d<=4 and (select count(distinct language) from campus.editions where id=d and language in ('ru','en','zh') and labor_id is not null)=3 labor,
 exists(select from campus.production where day<=d) country
 from generate_series(1,180) d`);
  return rows as {
    d: number;
    media: boolean;
    labor: boolean;
    country: boolean;
  }[];
}
export function missingArchive(
  records: Awaited<ReturnType<typeof archiveGaps>>,
  kind: Settings["archive"],
  first: number,
  last: number,
) {
  if (!kind) return;
  if (kind !== "country" && process.env.CATARIUM_MEDIA_PREVIEW !== "1")
    return "Архив этого раздела недоступен";
  for (let day = first; day <= last; day++) {
    if (!records.some((r) => r.d === day && r[kind]))
      return "Нет данных архива за день " + day;
  }
}

export function localizedCase(id: string, locale: string) {
  const item = cases.find((t) => t.id === id);
  if (!item) return {};
  const i = locale === "en" ? 1 : locale === "zh" ? 2 : 0;
  return { title: item.title[i], prompt: item.prompt[i] };
}
function exercises(locale: string): CatalogSpec[] {
  return [
    ...bank.map((t) => t.spec),
    ...(process.env.CATARIUM_MEDIA_PREVIEW === "1"
      ? [{ ...aventaSpec(locale), firstDay: 1, lastDay: 6 }]
      : []),
    ...introCases.map((t) => t.spec),
  ];
}
export function systemCheck(
  id: string,
  locale: string,
): CatalogSpec | undefined {
  if (id === legacyProperty.spec.id) return legacyProperty.spec;
  return exercises(locale).find((s) => s.id === id);
}
export async function catalogue(
  c: Connection,
  user: string,
  locale = "ru",
  withDrafts = false,
) {
  const pilot = process.env.CATARIUM_MEDIA_PREVIEW === "1";
  const system = exercises(locale);
  if (pilot)
    for (const t of cases)
      system.push({
        id: t.id,
        archive: t.archive,
        title: t.title[0],
        prompt: t.prompt[0],
        ...localizedCase(t.id, locale),
        fields: [],
        submissionMode: "single_pdf",
        firstDay: t.firstDay,
        lastDay: t.lastDay,
        worldDay: t.lastDay,
        issueDay: 10,
        suggestedDue: t.due,
        facts: t.facts.map((f) => ({ ...f })),
        pendingRelease: false,
      });
  const { rows } = await c.query(
    "select id,definition,spec from homework_templates where teacher_id=$1 order by created_at desc,id",
    [user],
  );
  const superseded = new Set(
    rows.map((r) => r.definition?.catalog?.draftId).filter(Boolean),
  );
  const list: CatalogSpec[] = [...system];
  for (const r of rows) {
    if (r.spec.draft && (!withDrafts || superseded.has(r.id))) continue;
    const { catalog, ...definition } = r.definition;
    list.push({
      ...r.spec,
      id: r.id,
      definition,
      facts: catalog?.facts,
      systemCheck: catalog?.systemCheck,
    });
  }
  const archive = await archiveGaps(c);
  return list.map((t) => {
    const firstDay = t.firstDay ?? 1,
      lastDay = t.lastDay ?? t.worldDay ?? 1;
    return {
      ...exerciseText(t, locale),
      firstDay,
      lastDay,
      submissionMode: submissionMode(t),
      templateVersion: t.templateVersion ?? t.id,
      archiveError: missingArchive(archive, t.archive, firstDay, lastDay),
    };
  });
}

// Only public data is copied into homework.spec, even for automatic issuance.
export function issuedSpec(template: CatalogSpec) {
  const result = { ...template };
  delete result.definition;
  delete result.systemCheck;
  delete result.facts;
  delete result.archiveError;
  return result;
}
