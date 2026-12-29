import type { Locale } from "@/app/[lang]/dictionaries";
import { courseDate, mainHour } from "../course-calendar";
import { aventaId } from "./aventa";
import { newsroom } from "./editorial";
import type { Offer } from "./market";
import { crewPost, storySpeakers } from "./media-posts";
import { headline, report } from "./news-copy";
import type { Country } from "./politics-snapshot";
import { proceedings, type Publication } from "./proceedings";
import { publicComment } from "./public-comments";
import { checksum, type Sources } from "./release-data";
import { personalCourse, latest, materialRows } from "./course-delivery";
import { editPilot } from "./social-pilot";
import { stories } from "./story-comments";

export const mediaTask = "media-01";
export class MediaSourceError extends Error {}

type Dated = { date: string; clock?: string; repostOf?: string };
export function firstReports<T extends Dated>(reports: T[]) {
  const primary = reports.filter((p) => !p.repostOf);
  const firstDay = primary.map((p) => p.date).sort()[0];
  const sameDay = primary.filter((p) => p.date === firstDay);
  // Day-only reports cannot be ordered relative to the first known time.
  const clock = sameDay.flatMap((p) => (p.clock ? [p.clock] : [])).sort()[0];
  return sameDay.filter((p) => !p.clock || p.clock === clock);
}
type Author = {
  id: string;
  name: string;
  role: string;
  partyId?: string;
  party?: string;
  politician?: boolean;
};
type Document = Dated & {
  id: string;
  title: string;
  author: Author;
  text: string;
  fragment: string;
  language: Locale;
  revision: string;
};
export type MediaEvidence = {
  status: string;
  limit: string;
  sources: Document[];
};

export function mediaKey(
  data: Pick<
    Sources,
    "editions" | "responses" | "vacancies" | "scenarios" | "pilot"
  >,
  start: string,
  variant: number,
  at: (day: number) => Country,
  lang: string,
) {
  if (data.pilot?.deliveries) {
    const v = latest(data.pilot, 4);
    data = {
      ...data,
      pilot: personalCourse(data.pilot, { variant, countryAt: at }, 4),
      vacancies: v
        ? materialRows(data.vacancies, v, "vacancies")
        : data.vacancies,
    };
  }
  const locale: Locale = lang === "en" || lang === "zh" ? lang : "ru";
  const t = (ru: string, en: string, zh: string) =>
    locale === "en" ? en : locale === "zh" ? zh : ru;
  const missing = (path: string): never => {
    throw new MediaSourceError(path);
  };
  const paper = (
    id: string,
    day: number,
    clock: string | undefined,
    title: string,
    author: Author,
    text: string,
    fragment = text,
  ): Document => {
    if (
      !text ||
      !fragment ||
      !text.includes(fragment) ||
      !author.name ||
      !author.id ||
      !author.role
    )
      missing(id);
    const item = {
      id,
      date: courseDate(start, day),
      clock,
      title,
      author,
      text,
      fragment,
      language: locale,
    };
    return { ...item, revision: checksum(item) };
  };
  const responses = data.responses.filter(
    (p) => p.story === 1 && p.language === locale && p.company_id === aventaId,
  ) as unknown as Publication[];
  const cast = storySpeakers(at, responses, variant);
  const meeting = proceedings(cast, locale)[0];
  if (!meeting?.closing?.meeting || cast.length !== 2)
    return missing("responses/1");
  const edition = (day: number, language: Locale = locale) =>
    data.editions.find(
      (e) =>
        e.id === day && e.language === language && e.company_id === aventaId,
    ) ?? missing("editions/" + day + "/" + language);
  const news = (day: number) => {
    const e = edition(day),
      canonical = edition(day, "ru");
    if (!e.content || !e.author || !canonical.author)
      return missing("editions/" + day);
    const fragment = report(day, locale, String(e.content), data.pilot);
    // Days 1 and 4 have neither job notices nor subsequent economic effects.
    const text = newsroom(
      at(day),
      variant,
      responses.filter((p) => p.day <= day),
      locale,
    ).article(day, fragment, [], []);
    return paper(
      "news/" + day,
      day,
      String(mainHour(day)).padStart(2, "0") + ":00",
      headline(day, locale, data.pilot),
      {
        id: "author/" + checksum(canonical.author),
        name: String(e.author),
        role: t("Автор новости", "Reporter", "记者"),
      },
      text,
      fragment,
    );
  };
  const opening = news(1),
    closing = news(4);
  const voice =
    publicComment(1, locale, variant, data.pilot) ?? missing("news/1/expert");
  const expert = paper(
    "news/1#expert",
    1,
    opening.clock,
    opening.title,
    {
      id: "expert/" + stories[1].expert,
      name: voice.expert,
      role: t("Эксперт", "Expert", "专家"),
    },
    voice.comment,
  );
  const jobs = data.vacancies as unknown as Offer[];
  if (
    !jobs.some(
      (j) => j.company_id === aventaId && j.opens <= 2 && j.closes >= 2,
    )
  )
    return missing("vacancies/2");
  const mark = crewPost(locale, jobs, [], data.pilot);
  const company =
    (edition(1).tags as string[])?.[0] ?? missing("editions/1/tags");
  const blog = t("Блог", "Blog", "博客"),
    business = t("Блог компании", "Company blog", "公司博客");
  const drafts = [
    { day: 1, id: "company-1", by: company, kind: business, body: "" },
    ...cast.map((p) => {
      const person = p.speaker ?? missing("responses/" + p.day + "/speaker");
      return {
        id: "person-" + p.day,
        day: p.day,
        by: person.name,
        kind: blog,
        profile: "/" + locale + "/politics/persons/" + person.uuid,
        body: "",
      };
    }),
  ];
  // Claim tags belong to the teacher's edition. Only the blog post raises
  // the hypothesis in this story. Hiring notices do not make that claim.
  const crewAuthors = new Map([
    [
      mark.id,
      { id: mark.profile.split("/").at(-1)!, name: mark.by, role: mark.role },
    ],
  ]);
  const published = editPilot(drafts, locale, 4, variant, mark, data.pilot);
  const post = (id: string, author: Author) => {
    const p = published.find((p) => p.id === id) ?? missing(id);
    return paper(id, p.day, p.clock, p.kind, author, p.body);
  };
  const claims = firstReports(
    published.flatMap((p) => {
      const author = crewAuthors.get(p.id);
      return author ? [post(p.id, author)] : [];
    }),
  );
  if (!claims.length) return missing("crew");
  const companyReply = post("company-3", {
    id: aventaId,
    name: company,
    role: business,
  });
  const statements = cast
    .sort((a, b) => a.day - b.day)
    .map((p) => {
      if (!p.speaker || !p.partyId)
        return missing("responses/" + p.day + "/party");
      const party =
        p.party === "Зеленый Катариум"
          ? t(p.party, "Green Catarium", "绿色卡塔里乌姆")
          : p.party === "Баланс и перспектива"
            ? t(p.party, "Balance and Perspective", "平衡与前景")
            : p.party;
      return post("person-" + p.day, {
        id: p.speaker.uuid,
        name: p.speaker.name,
        role: t("Политик", "Politician", "政治人物"),
        partyId: p.partyId,
        party,
        politician: true,
      });
    });
  const minutes = paper(
    "proceedings/" + meeting.story,
    meeting.closing.reply.day,
    undefined,
    t("Протокол заседания", "Meeting minutes", "会议记录"),
    {
      id: "meeting/" + meeting.story,
      name: meeting.project,
      role: t("Заседание", "Meeting", "会议"),
    },
    meeting.closing.decision,
  );
  const [first, second] = statements.map((p) => p.author.name);
  const evidence: MediaEvidence[] = [
    {
      status: t(
        "Обследование восьми платформ. Шесть протоколов подписаны, две платформы ждут повторного осмотра.",
        "Eight platforms. Six signed records and two reinspections pending.",
        "共八座平台，六座已签署记录，两座待复检。",
      ),
      limit: t(
        "Повторный осмотр сам по себе не устанавливает нарушение.",
        "Reinspection alone does not establish a violation.",
        "复检本身不能证明违规。",
      ),
      sources: [opening, closing],
    },
    {
      status:
        claims.map((p) => p.author.name).join(", ") +
        " · " +
        t(
          "Первое предположение о новой бригаде в материалах за этот период.",
          "First suggestion of a new crew in the selected period.",
          "这段时间的报道中最早提出新组班组的说法。",
        ),
      limit: t(
        "Это гипотеза автора.",
        "This is the author's hypothesis.",
        "这是作者的推测。",
      ),
      sources: claims,
    },
    {
      status: t(
        "Компания принимает отклики на постоянное место и выезд отдельно.",
        "Applications for the permanent job and the survey trip are separate.",
        "长期岗位和出海检测岗位分别接收申请。",
      ),
      limit: t(
        "Сведений о подписанных трудовых договорах нет.",
        "No signed employment contracts are documented.",
        "没有签订劳动合同的记录。",
      ),
      sources: [companyReply],
    },
    {
      status: expert.author.name + " · " + expert.fragment,
      limit: t(
        "Комментарий не является решением заседания.",
        "This comment is not a meeting decision.",
        "专家意见不代表会议决定。",
      ),
      sources: [expert],
    },
    {
      status: t(
        `${first} выступает за публикацию показаний по каждой платформе. ${second} поддерживает повторный осмотр с отдельным указанием стоимости.`,
        `${first} calls for publishing readings by platform. ${second} supports reinspection with a separate cost estimate.`,
        `${first}主张逐座公布数据，${second}支持复检并单列费用。`,
      ),
      limit: t(
        "Позиции участников не заменяют протокол.",
        "The speakers’ views do not replace the minutes.",
        "发言人的立场不能代替会议记录。",
      ),
      sources: statements,
    },
    {
      status: minutes.text,
      limit: t(
        "Этим документом бюджетное финансирование не одобрено.",
        "These minutes do not approve public funding.",
        "该文件没有批准财政拨款。",
      ),
      sources: [minutes],
    },
  ];
  return {
    expected: [],
    labels: [],
    ratios: undefined,
    facts: evidence.map((e) => e.status),
    evidence,
    proof: evidence.map((e) =>
      e.sources.map((s) => ({ id: s.id, revision: s.revision })),
    ),
  };
}
