import { biographyLabels, offices, focus } from "../biography-labels";
import type { ResearchTable } from "../homework-builder";
import type { Country, Person } from "./politics-snapshot";
import type { Transfer } from "./personnel";
import type { Row } from "./builder-data";
import { careerV1 } from "./career";
import { affiliations, speakers } from "./profile-links";
import { proceedings, type Publication } from "./proceedings";

// Freeze the content without names. Speakers are resolved against each
// student's semester roster, including for students enrolling after issue.
export function researchSnapshot(publications: Publication[]) {
  return { version: 1, publications, records: proceedings(publications, "ru") };
}
type Snapshot = ReturnType<typeof researchSnapshot>;
function identity(p: Person) {
  return {
    Имя: p.name,
    Пол: p.gender,
    Партия: p.parties.flatMap((m) =>
      m.is_active && m.political_party ? [m.political_party.name] : [],
    ),
    Министерства: p.ministries.flatMap((m) =>
      m.is_active && m.ministry ? [m.ministry.name] : [],
    ),
    "В правительстве": p.government.some((g) => g.is_active) ? "Да" : "Нет",
  };
}
function careerRows(p: Person): Row[] {
  const info = identity(p);
  return careerV1(p).periods.map((item) => ({
    ...info,
    Этап: biographyLabels.ru[item.kind],
    Организация:
      item.kind === "study"
        ? p.education[item.index].university?.name
        : item.kind === "service"
          ? null
          : offices[item.sector][0],
    "Тема совета": item.kind === "policy" ? focus[item.sector][0] : null,
    "Номер образования": item.kind === "study" ? item.index + 1 : null,
    "Год начала": item.from,
    "Год окончания": item.to,
    Лет: item.to - item.from + 1,
  }));
}
type Interaction = { a: Person; b: Person; story: number; meeting: boolean };
function pairs(people: Person[], events: Interaction[]): Row[] {
  const groups = people.map(affiliations);
  const result: Row[] = [];
  const key = (a: Person, b: Person) =>
    a.uuid < b.uuid ? a.uuid + b.uuid : b.uuid + a.uuid;
  const index = new Map<string, Interaction[]>();
  for (const e of events) {
    const k = key(e.a, e.b);
    index.set(k, [...(index.get(k) ?? []), e]);
  }
  for (const [i, a] of people.entries()) {
    const own = [...groups[i].entries()];
    for (let j = i + 1; j < people.length; j++) {
      const b = people[j];
      const history = index.get(key(a, b));
      const shared = own.filter(([id]) => groups[j].has(id));
      if (!shared.length && !history) continue;
      const meetings = history?.filter((h) => h.meeting).length ?? 0;
      const names = (kind: string) =>
        shared.flatMap(([, m]) => (m.kind === kind && m.name ? [m.name] : []));
      result.push({
        Участники: [a.name, b.name],
        "Общие вузы": names("university"),
        "Общие партии": names("party"),
        "Общие министерства": names("ministry"),
        "Общих организаций": shared.length,
        Встреч: meetings,
        "Письменных обменов": (history?.length ?? 0) - meetings,
        Протоколы: history?.map((e) => String(e.story)) ?? [],
      });
    }
  }
  return result;
}
export function researchRows(
  name: Exclude<ResearchTable, "storyLinks">,
  country: Country,
  people: Person[],
  snapshot: Snapshot,
  history: Transfer[],
  variant = 0,
): Row[] {
  if (name === "careers") return people.flatMap(careerRows);
  if (name === "transfers")
    return history.map((t) => ({
      "Учебный день": t.day,
      Сюжет: t.day / 4,
      Министерство: t.ministry,
      Отставка: t.outgoing.name,
      Назначение: t.incoming.name,
      Участники: [t.outgoing.name, t.incoming.name],
    }));
  const byId = new Map(people.map((p) => [p.uuid, p]));
  const published = speakers(
    { ...country, people },
    snapshot.publications,
    variant,
  );
  function person(id?: string) {
    const p = id && byId.get(id);
    if (!p) throw Error("Missing speaker");
    return p;
  }
  if (name === "speeches")
    return published.map((e) => ({
      ...identity(person(e.speaker?.uuid)),
      "Учебный день": e.day,
      Протокол: e.story,
      Роль: e.day % 4 === 3 ? "Инициатор" : "Ответ",
      Проект: e.project,
      Компания: e.company,
      Ведомство: e.ministry_name,
      Заявление: e.statement,
      Издание: e.outlet,
      "Факт публикации": e.evidence,
    }));
  const roster = new Map(published.map((r) => [r.day, r.speaker?.uuid]));
  const closed = snapshot.records.flatMap((r) =>
    r.closing
      ? [
          {
            story: r.story,
            a: person(roster.get(r.motion.day)),
            b: person(roster.get(r.closing.reply.day)),
            meeting: r.closing.meeting,
            r,
            closing: r.closing,
          },
        ]
      : [],
  );
  if (name === "connections") return pairs(people, closed);
  return closed.map(({ a, b, r, closing }) => ({
    Протокол: r.story,
    "Учебный день": closing.reply.day,
    "День инициативы": r.motion.day,
    Формат: closing.meeting ? "Очная встреча" : "Письменный обмен",
    Законопроект: r.bill ? "Да" : "Нет",
    Инициатор: a.name,
    "Второй участник": b.name,
    Участники: [a.name, b.name],
    "Партия инициатора": r.motion.party,
    "Партия ответа": closing.reply.party,
    Проект: r.project,
    Компания: r.company,
    Ведомство: r.ministry,
    Инициатива: r.motion.statement,
    Ответ: closing.reply.statement,
    Решение: closing.decision,
  }));
}
