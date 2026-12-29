import type { Country } from "./politics-snapshot";
import { uuid } from "./world-id.mjs";
import { speakers } from "./profile-links";
import { proceedings, type Publication } from "./proceedings";
import { decisionV1, legislation } from "./legislation";
import { marketAt, type Offer } from "./market";
import { economyV1, type Rule } from "./economy";
import type { Row } from "./builder-data";

export type Listing = Offer & { title: string };
export type StorySource = {
  jobs: Listing[];
  articles: { id: number; company_id: string; story: number; title: string }[];
};
// The project slots are generated in db/world.mjs. Extra positions supplied by
// teachers belong to the market, not to the pre-existing four-day plot.
const projectIds = new Set(
  Array.from({ length: 45 }, (_, i) =>
    [0, 2, 3]
      .slice(0, 1 + (i % 3))
      .map((j) => uuid("job" + (i % 25) + "-" + j + "-" + (4 * i + 2))),
  ).flat(),
);
export function storyJob(id: string) {
  return projectIds.has(id);
}
export function featuredJob(
  jobs: Listing[],
  company: string,
  day: number,
  variant: number,
  rules: Rule[],
) {
  const closing = day % 4 === 0,
    asOf = closing ? day - 1 : day;
  const available = jobs.filter(
    (j) =>
      j.company_id === company &&
      j.opens <= asOf &&
      asOf <= j.closes &&
      (!closing || j.closes === asOf),
  );
  const project = available.filter((j) => storyJob(j.id));
  const pool = project.length ? project : available;
  const latest = Math.max(...pool.map((j) => j.opens));
  const candidates = pool
    .filter((j) => j.opens === latest)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (!candidates.length) return;
  return marketAt(
    asOf,
    variant,
    rules,
  )(candidates[variant % candidates.length]);
}
export function storyLinks(
  country: Country,
  variant: number,
  day: number,
  rows: Publication[],
  source: StorySource,
  rules: Rule[],
  speakerVariant = variant,
): Row[] {
  const motions = proceedings(
    speakers(
      country,
      rows.filter((r) => r.day <= day),
      speakerVariant,
    ),
    "ru",
  );
  const effects = economyV1(rules, day, variant);
  return motions.reverse().map((r, i) => {
    const at = r.motion.day;
    const article = source.articles.find(
      (n) => n.id === at && n.story === r.story && n.company_id === r.companyId,
    );
    const job = featuredJob(source.jobs, r.companyId, at, variant, rules);
    const person = country.people.find((p) => p.uuid === r.motion.person?.uuid);
    if (
      !article ||
      !job ||
      job.opens !== at - 1 ||
      !person ||
      !person.parties.some(
        (m) => m.is_active && m.political_party_uuid === r.motion.partyId,
      )
    )
      throw Error("Inconsistent story " + r.story);
    const law = legislation(r, day, variant, country, "ru");
    const vote = variant ? decisionV1(r.story, day, variant) : null;
    const effect = effects.find(
      (e) => e.story === r.story && e.company_id === r.companyId,
    );
    return {
      "Номер строки": i + 1,
      "День среза": day,
      Сюжет: r.story,
      Проект: r.project,
      "ID компании": r.companyId,
      Компания: r.company,
      "День новости": at,
      Новость: article.title,
      Издание: r.motion.outlet,
      "ID политика": person.uuid,
      Инициатор: person.name,
      "ID партии": r.motion.partyId,
      Партия: r.motion.party,
      Заявление: r.motion.statement,
      "ID второго участника": r.closing?.reply.person?.uuid,
      Ответил: r.closing?.reply.person?.name,
      Ответ: r.closing?.reply.statement,
      "Процедурное решение": r.closing?.decision,
      "ID вакансии": job.id,
      "Вакансия из новости": job.title,
      "День открытия": job.opens,
      "Зарплата от": job.salary_min,
      "Зарплата до": job.salary_max,
      "Статус на дату среза": day <= job.closes ? "Открыта" : "Закрыта",
      Законопроект: law?.title,
      "День голосования": vote?.voteDay,
      "Голосов за": vote?.yes,
      "Итог голосования": vote
        ? vote.effective
          ? "Принят"
          : "Отклонён"
        : null,
      "Голосовали за": vote
        ? law?.ballots.filter((b) => b.yes).map((b) => b.name)
        : null,
      "Голосовали против": vote
        ? law?.ballots.filter((b) => !b.yes).map((b) => b.name)
        : null,
      "ID вакансии по закону": effect?.job.id,
      "Вакансия по закону": effect?.job.title,
      "День вступления в силу": effect?.job.opens,
      "Предложение по закону от": effect?.job.salary_min,
      "Предложение по закону до": effect?.job.salary_max,
      "Результат набора": effect?.label,
      "Расходы по закону": effect?.cost ?? 0,
      "Изменение штата": effect?.staff ?? 0,
    };
  });
}
