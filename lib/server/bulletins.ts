import { registryLabel } from "@/lib/registry-label";
import {
  crises,
  crisisAt,
  availableInCrisis,
  crisisPay,
  type Crisis,
} from "./crisis";
import type { Country } from "./politics-snapshot";
import { newsroom } from "./editorial";
import { economySQL, economyV1, type Rule } from "./economy";
import { scopedRows } from "./release-data";
import { rows } from "./api";
import { politicalState } from "./politics";
import { type Publication } from "./proceedings";
import { legislation } from "./legislation";
import { featuredJob } from "./story-links";
import type { Offer } from "./market";

type Event = {
  content: string;
  day_number: number;
  company_id: string;
};
export async function bulletins(
  user: string,
  lang: string,
  events: Event[],
  current: number,
  includeGuide = false,
  resolved?: Awaited<ReturnType<typeof politicalState>>,
) {
  const map = new Map<
    number,
    { text: string; links: { path: string; label: string }[] }
  >();
  if (!events.length) return map;
  const last = Math.max(...events.map((e) => e.day_number));
  const state =
    resolved === undefined
      ? await politicalState(user, last, "media")
      : resolved;
  if (!state) return map;
  const [responses, jobs, rules, periods] = await Promise.all([
    rows(
      "select r.*,c.outlet,c.evidence from campus.responses r join campus.coverage c on c.event_id=r.day and c.language=r.language and c.desk=0 where r.language=$1 and r.day<=$2 order by r.day",
      [lang, last],
    ) as Promise<Publication[]>,
    scopedRows(
      state.groupId,
      last,
      lang,
      "select id,company_id,opens,closes,employment_type,salary_min,salary_max,coalesce(to_jsonb(v)->>('title_'||$1::text),title) as title from campus.vacancies v where opens<=$2 order by opens desc,id",
      [lang, last],
    ) as Promise<(Offer & { title: string })[]>,
    rows(economySQL, [last]) as Promise<Rule[]>,
    includeGuide ? crises(state.groupId, current) : [],
  ]);
  return renderBulletins(
    state,
    lang,
    events,
    current,
    responses,
    jobs,
    rules,
    includeGuide,
    periods,
  );
}

// Shared by the live reader and the offline semester consistency check.
export function renderBulletins(
  state: {
    country: Country;
    variant: number;
    countryAt?: (day: number) => Country;
  },
  lang: string,
  events: Event[],
  current: number,
  responses: Publication[],
  jobs: (Offer & { title: string })[],
  rules: Rule[],
  includeGuide = true,
  periods: Crisis[] = [],
) {
  const map = new Map<
    number,
    { text: string; links: { path: string; label: string }[] }
  >();
  const common = state.countryAt
    ? undefined
    : newsroom(state.country, state.variant, responses, lang);
  const t = (ru: string, en: string, zh: string) =>
    lang === "en" ? en : lang === "zh" ? zh : ru;
  for (const event of events) {
    const { day_number: day, company_id } = event;
    const country = state.countryAt?.(day) ?? state.country;
    const { statements, records, article } =
      common ??
      newsroom(
        country,
        state.variant,
        responses.filter((r) => r.day <= day),
        lang,
      );
    const effects = economyV1(rules, day, state.variant, lang);
    event.content = article(day, event.content, effects, jobs);
    if (!includeGuide) continue;
    const links: { path: string; label: string }[] = [];
    const lines: string[] = [];
    for (const r of records) {
      if (
        !r.bill ||
        !r.closing ||
        ![r.story * 4 + 2, r.story * 4 + 3].includes(day)
      )
        continue;
      const law = legislation(r, day, state.variant, country, lang);
      if (!law || (day % 4 === 3 && !law.active)) continue;
      lines.push(
        [
          t("Парламент", "Parliament", "议会"),
          law.title,
          r.company,
          law.status,
          law.effect,
        ].join(" · "),
      );
      links.push({
        path: "politics?tab=journal&story=" + r.story,
        label: law.title,
      });
    }
    for (const e of effects) {
      if (
        ![e.job.opens, e.close, e.close + 30, e.close + 60].includes(day) ||
        (e.state === "unfilled" && day > e.close)
      )
        continue;
      const company =
        records.find((r) => r.story === e.story)?.company ?? e.name;
      const amount =
        e.state === "open"
          ? e.job.salary_min + "–" + e.job.salary_max + " KAT"
          : t("Расходы за весь период", "Total costs", "总费用") +
            " " +
            e.cost +
            " KAT";
      lines.push([company, e.job.title, e.label, amount].join(" · ") + ".");
      if (e.job.closes >= current)
        links.push({
          path: "labor-market/vacancies/" + e.job.id,
          label: e.job.title,
        });
      if (company_id !== e.company_id)
        links.push({
          path: "labor-market/companies/" + e.company_id,
          label: company,
        });
    }
    const response = statements.find(
      (r) => r.day === day && r.company_id === company_id,
    );
    if (response?.speaker) {
      lines.push(
        registryLabel(response.speaker.name, lang) +
          " · " +
          registryLabel(response.party, lang) +
          " — " +
          response.statement,
      );
      links.push({
        path: "politics/persons/" + response.speaker.uuid,
        label: registryLabel(response.speaker.name, lang),
      });
      if (response.partyId)
        links.push({
          path: "politics/parties/" + response.partyId,
          label: registryLabel(response.party, lang),
        });
      const record = records.find((r) => r.closing?.reply.day === day);
      if (record?.closing)
        lines.push(
          t("Решение по инициативе", "Decision on the proposal", "提案决定") +
            " — " +
            record.closing.decision,
        );
    }
    // The fourth dispatch reports the previous day's project closure.
    const closing = day % 4 === 0;
    const affected = crisisAt(periods, day);
    const listing = featuredJob(
      affected ? jobs.filter(availableInCrisis) : jobs,
      company_id,
      day,
      state.variant,
      rules,
    );
    const job = affected && listing ? crisisPay(listing) : listing;
    if (job) {
      const pay = job.salary_min + "–" + job.salary_max + " KAT";
      const label = job.title + " · " + pay;
      lines.push(
        (closing
          ? t(
              "Завершён набор по проекту",
              "Project applications closed",
              "项目招聘已结束",
            )
          : t(
              "На день публикации открыт набор",
              "Open on publication day",
              "发布当天在招",
            )) +
          " — " +
          label +
          ".",
      );
      if (
        job.closes >= current &&
        (!crisisAt(periods, current) || availableInCrisis(job))
      )
        links.push({ path: "labor-market/vacancies/" + job.id, label });
      else if (closing)
        links.push({
          path: "news/" + job.opens,
          label:
            t("Открытие набора", "Hiring announcement", "招聘公告") +
            " · " +
            job.title,
        });
    }
    map.set(day, { text: lines.join(" "), links });
  }
  return map;
}
