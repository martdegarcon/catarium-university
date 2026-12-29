"use client";
import { localizedRegistry } from "@/lib/registry-label";
import { CourseDate } from "@/components/features/course-date";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { Locale } from "@/app/[lang]/dictionaries";
import type { Legislation } from "@/lib/server/legislation";
import type { Proceeding as BaseRecord } from "@/lib/server/proceedings";
import { Button } from "@/components/ui/button";

type Offer = {
  title: string;
  min: number;
  max: number;
  id: string | null;
  opens: number;
};
type Proceeding = BaseRecord & {
  projectOffer?: Offer;
  lawOffer?: Offer;
  hiring?: string;
  law?: Legislation;
  additions?: {
    id: string;
    day: number;
    bill: boolean;
    author: string;
    text: string;
  }[];
};
const copy = {
  ru: {
    title: "Встречи и инициативы",
    intro:
      "Учебные протоколы дополняют новости. Встреча подтверждена только там, где она указана в протоколе. Решение по инициативе не означает принятия закона.",
    all: "Все",
    bill: "Законопроект",
    motion: "Инициатива",
    meeting: "Очная встреча",
    written: "Письменный обмен",
    pending: "Ожидается ответ",
    author: "Инициатор",
    reply: "Второй участник",
    decision: "Решение по инициативе",
    source: "Факт из публикации",
    day: "День",
    search: "Имя, партия, компания или тема",
    empty:
      "Пока нет открытых инициатив. Первая появится на третьем учебном дне.",
    none: "Нет подходящих записей",
    more: "Показать ещё",
    reset: "Сбросить фильтры",
    error: "Не удалось загрузить журнал",
    loading: "Загрузка журнала…",
    protocol: "Учебный протокол",
    open: "В журнал",
    date: "Учебный день",
  },
  en: {
    title: "Meetings and motions",
    intro:
      "Simulated records supplement the news. Only explicit minutes confirm a meeting. A procedural decision does not enact a bill.",
    all: "All",
    bill: "Bill",
    motion: "Motion",
    meeting: "In-person meeting",
    written: "Written exchange",
    pending: "Awaiting reply",
    author: "Sponsor",
    reply: "Respondent",
    decision: "Procedural decision",
    source: "Reported fact",
    day: "Day",
    search: "Name, party, company or topic",
    empty: "The first motion appears on study day three.",
    none: "No matching records",
    more: "Show more",
    reset: "Clear filters",
    error: "Journal unavailable",
    loading: "Loading…",
    protocol: "Simulation record",
    open: "Journal",
    date: "Study day",
  },
  zh: {
    title: "会议与提案",
    intro:
      "教学记录补充新闻。只有明确记载的会面才算面谈。程序性决定并非立法通过。",
    all: "全部",
    bill: "法案草案",
    motion: "提案",
    meeting: "当面会议",
    written: "书面交流",
    pending: "等待回复",
    author: "发起人",
    reply: "答复人",
    decision: "程序决定",
    source: "报道事实",
    day: "教学日",
    search: "姓名、政党、企业或主题",
    empty: "第三个教学日出现首项提案。",
    none: "无匹配记录",
    more: "显示更多",
    reset: "重置筛选",
    error: "记录加载失败",
    loading: "加载中…",
    protocol: "教学记录",
    open: "查看记录",
    date: "教学日",
  },
};
const mode = (r: Proceeding) =>
  !r.closing ? "pending" : r.closing.meeting ? "meeting" : "written";
export function RecordCard({
  record: r,
  locale,
  embedded = false,
}: {
  record: Proceeding;
  locale: Locale;
  embedded?: boolean;
}) {
  const t = copy[locale];
  const root = "/" + locale;
  const teacher = useSession().data?.user.role === "teacher";
  return (
    <article
      id={"protocol-" + r.story}
      className="rounded-2xl border bg-card p-5 space-y-4 scroll-mt-6"
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">
          {t.protocol} № {r.story}
        </span>
        <span className="rounded-lg px-2 py-1 bg-muted font-medium">
          {r.bill ? t.bill : t.motion}
        </span>
        <span className="rounded-lg px-2 py-1 bg-primary/10 text-foreground">
          {t[mode(r)]}
        </span>
        {embedded && (
          <Link
            className="ml-auto underline"
            href={root + "/politics?tab=journal&story=" + r.story}
          >
            {t.open}
          </Link>
        )}
      </div>
      <header>
        <h3 className="text-lg font-semibold">{r.project}</h3>
        <div className="text-sm text-muted-foreground mt-1">
          <Link
            className="hover:underline"
            href={root + "/labor-market/companies/" + r.companyId}
          >
            {r.company}
          </Link>{" "}
          ·{" "}
          {r.ministryId ? (
            <Link
              className="hover:underline"
              href={root + "/politics/ministries/" + r.ministryId}
            >
              {r.ministry}
            </Link>
          ) : (
            r.ministry
          )}
        </div>
      </header>
      <div className={r.closing ? "grid grid-cols-2 gap-4" : ""}>
        {[r.motion, r.closing?.reply].map(
          (entry, i) =>
            entry && (
              <section
                key={entry.day}
                className="space-y-2 rounded-xl bg-muted/50 p-4"
              >
                <p className="text-sm text-muted-foreground">
                  <CourseDate lang={locale} prefix={t.day} day={entry.day} /> ·{" "}
                  {i ? t.reply : t.author}
                </p>
                <div>
                  {entry.person && (
                    <Link
                      className="font-semibold underline underline-offset-4"
                      href={root + "/politics/persons/" + entry.person.uuid}
                    >
                      {entry.person.name}
                    </Link>
                  )}
                  <div className="text-sm">
                    {entry.partyId ? (
                      <Link
                        className="hover:underline"
                        href={root + "/politics/parties/" + entry.partyId}
                      >
                        {entry.party}
                      </Link>
                    ) : (
                      entry.party
                    )}
                  </div>
                </div>
                <p>{entry.statement}</p>
                <details className="text-sm text-muted-foreground">
                  <summary className="cursor-pointer">{t.source}</summary>
                  <p className="my-2">{entry.evidence}</p>
                </details>
                <Link
                  className="text-sm underline"
                  href={root + "/news/" + entry.day}
                >
                  <CourseDate lang={locale} prefix={t.day} day={entry.day} />
                </Link>
              </section>
            ),
        )}
      </div>
      {r.closing && (
        <div className="border-l-2 border-primary pl-4">
          <h4 className="text-sm font-semibold">
            {t.decision} ·{" "}
            <CourseDate
              lang={locale}
              prefix={t.day}
              day={r.closing.reply.day}
            />
          </h4>
          <p>{r.closing.decision}</p>
          {teacher && r.motion.person && r.closing.reply.person && (
            <Link
              className="inline-block mt-2 text-sm underline underline-offset-4"
              href={`${root}/politics?tab=graph&person=${r.motion.person.uuid}&with=${r.closing.reply.person.uuid}`}
            >
              {locale === "ru"
                ? "Сравнить участников"
                : locale === "en"
                  ? "Compare participants"
                  : "比较参与者"}
            </Link>
          )}
        </div>
      )}
      {r.additions?.map((a) => (
        <section className="rounded-xl border p-4 space-y-2" key={a.id}>
          <p className="text-sm text-muted-foreground">
            {t.day} {a.day} ·{" "}
            {a.bill
              ? t.bill
              : { ru: "Выступление", en: "Statement", zh: "发言" }[locale]}
          </p>
          <h4 className="font-semibold">{a.author}</h4>
          <p className="whitespace-pre-line">{a.text}</p>
        </section>
      ))}
      {r.law && (
        <section className="rounded-xl border bg-muted/30 p-4 space-y-3">
          <h4 className="font-semibold">{r.law.title}</h4>
          <p className="font-medium text-sm">{r.law.status}</p>
          {!!r.law.ballots.length && (
            <details>
              <summary className="cursor-pointer text-sm underline underline-offset-4">
                {
                  {
                    ru: "Учебное голосование · для принятия нужно 3 голоса",
                    en: "Simulated vote · 3 votes needed",
                    zh: "模拟表决 · 至少三票通过",
                  }[locale]
                }
              </summary>
              {r.law.ballots.map((v) => (
                <div
                  key={v.party}
                  className="grid grid-cols-[1fr_1fr_auto] items-center gap-3 border-b py-2 text-sm"
                >
                  <span>{v.party}</span>
                  <Link
                    className="underline"
                    href={root + "/politics/persons/" + v.id}
                  >
                    {v.name}
                  </Link>
                  <strong>
                    {v.yes
                      ? { ru: "За", en: "Yes", zh: "赞成" }[locale]
                      : { ru: "Против", en: "No", zh: "反对" }[locale]}
                  </strong>
                </div>
              ))}
            </details>
          )}
          {r.law.effect && <p>{r.law.effect}</p>}
          <Link
            className="inline-block underline"
            href={root + "/labor-market/companies/" + r.companyId}
          >
            {r.company}
          </Link>
        </section>
      )}
      {[r.projectOffer, r.lawOffer].map((job, i) => {
        if (!job) return null;
        const text = job.title + " · " + job.min + "–" + job.max + " KAT";
        return (
          <div
            key={i}
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm"
          >
            <div>
              <p className="text-muted-foreground">
                {i
                  ? {
                      ru: "Набор по закону",
                      en: "Hiring under the law",
                      zh: "依法招聘",
                    }[locale]
                  : {
                      ru: "Вакансия из новости",
                      en: "Job in the article",
                      zh: "报道中的岗位",
                    }[locale]}{" "}
                ·{" "}
                <Link className="underline" href={root + "/news/" + job.opens}>
                  <CourseDate lang={locale} prefix={t.day} day={job.opens} />
                </Link>
              </p>
              {job.id ? (
                <Link
                  className="font-medium underline"
                  href={root + "/labor-market/vacancies/" + job.id}
                >
                  {text}
                </Link>
              ) : (
                <p>{text}</p>
              )}
            </div>
            <span className="rounded-md bg-muted px-2 py-1">
              {i
                ? r.hiring
                : job.id
                  ? { ru: "Открыта", en: "Open", zh: "招聘中" }[locale]
                  : { ru: "Закрыта", en: "Closed", zh: "已结束" }[locale]}
            </span>
          </div>
        );
      })}
    </article>
  );
}
const filters = ["all", "meeting", "written", "pending", "bill"] as const;
export function Journal({ locale }: { locale: Locale }) {
  const t = copy[locale],
    params = useSearchParams();
  const story = params.get("story");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [limit, setLimit] = useState(5);
  const { data, error } = useQuery<{ day: number; records: Proceeding[] }>({
    queryKey: ["journal", locale],
    select: (data) => localizedRegistry(data, locale),
    queryFn: async () => {
      const res = await fetch(
        "/api/consequences?scope=journal&locale=" + locale,
      );
      if (!res.ok) throw Error("Journal unavailable");
      return res.json();
    },
    refetchInterval: 30000,
    retry: 1,
  });
  if (error) return <p role="alert">{t.error}</p>;
  if (!data) return <p>{t.loading}</p>;
  const matches = data.records.filter((r) => {
    if (story && r.story !== Number(story)) return false;
    if (
      filter !== "all" &&
      !(filter === "bill"
        ? r.bill || r.additions?.some((a) => a.bill)
        : mode(r) === filter)
    )
      return false;
    const text = [
      r.story,
      r.project,
      r.projectOffer?.title,
      r.lawOffer?.title,
      r.company,
      r.ministry,
      r.closing?.decision,
      ...(r.additions ?? []).flatMap((a) => [a.text, a.author]),
      r.law?.title,
      r.law?.status,
      ...(r.law?.ballots.map((b) => b.name) ?? []),
      ...[r.motion, r.closing?.reply].flatMap((e) => [
        e?.person?.name,
        e?.party,
        e?.statement,
      ]),
    ]
      .join(" ")
      .toLowerCase();
    return query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((word) => text.includes(word));
  });
  function reset() {
    setQuery("");
    setFilter("all");
    setLimit(5);
    if (story) window.history.replaceState(null, "", "?tab=journal");
  }
  return (
    <section className="space-y-5">
      <div className="flex justify-between items-center gap-4">
        <h2 className="text-2xl font-semibold">
          {t.title} · {matches.length}
        </h2>
        <span className="text-muted-foreground">
          <CourseDate lang={locale} prefix={t.date} day={data.day} />
        </span>
      </div>
      <p className="text-sm text-muted-foreground">{t.intro}</p>
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((f) => (
          <Button
            key={f}
            size="sm"
            variant={filter === f ? "default" : "outline"}
            aria-pressed={f === filter}
            onClick={() => {
              setFilter(f);
              setLimit(5);
            }}
          >
            {t[f]}
          </Button>
        ))}
        <input
          type="search"
          className="bg-background border rounded-lg px-3 py-2 text-sm flex-1 min-w-64"
          placeholder={t.search}
          aria-label={t.search}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(5);
          }}
        />
        {(story || query || filter !== "all") && (
          <Button variant="ghost" size="sm" onClick={reset}>
            {t.reset}
          </Button>
        )}
      </div>
      {!matches.length && (
        <p role="status" className="border rounded-xl p-6">
          {data.records.length ? t.none : t.empty}
        </p>
      )}
      {matches.slice(0, limit).map((record) => (
        <RecordCard key={record.story} record={record} locale={locale} />
      ))}
      {matches.length > limit && (
        <Button variant="outline" onClick={() => setLimit(limit + 5)}>
          {t.more} ({matches.length - limit})
        </Button>
      )}
    </section>
  );
}
