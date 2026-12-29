import { registryLabel } from "@/lib/registry-label";
import { CatalogImage } from "@/components/features/catalog-image";
import { socialPhoto } from "@/lib/server/catalog-runtime";
import { courseDate, calendarLabel } from "@/lib/course-calendar";
import { readingCourse, scopedRows } from "@/lib/server/release-data";
import { crewPost, storySpeakers } from "@/lib/server/media-posts";
import { editPilot } from "@/lib/server/social-pilot";
import { SocialFeed, type SocialPost } from "./social-feed";
import { recruitmentCopy } from "@/lib/server/recruitment-copy";
import Link from "next/link";
import { leaders, leaderPath } from "@/lib/opinion-leaders";
import { publicComment } from "@/lib/server/public-comments";
import { companyPost } from "@/lib/server/company-posts";
import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { authOptions } from "@/lib/server/auth";
import { politicalState } from "@/lib/server/politics";
import { rows } from "@/lib/server/api";
import { speakers } from "@/lib/server/profile-links";
import { storyPosts } from "@/lib/server/story-posts";
import { featuredJob, type Listing } from "@/lib/server/story-links";
import { economySQL, type Rule } from "@/lib/server/economy";
import type { Publication } from "@/lib/server/proceedings";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { NewsNavbar } from "@/components/features/news/navbar";
import type { Locale } from "@/app/[lang]/dictionaries";
import { politicalPost } from "@/lib/server/political-post";

export default async function Social({
  params,
  searchParams,
}: {
  searchParams: Promise<{
    post?: string;
    author?: string;
    profileOf?: string;
    origin?: string;
    feed?: string;
  }>;
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const { post, author, profileOf, origin, feed } = await searchParams;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role === "admin") notFound();
  const state = await politicalState(session.user.id, undefined, "media");
  const t = (ru: string, en: string, zh: string) =>
    lang === "ru" ? ru : lang === "zh" ? zh : en;
  const day = state?.day ?? 1;
  const course = await readingCourse(
    state?.groupId,
    day,
    session.user.id,
    "media",
  );
  const [publications, events, jobs, rules] = await Promise.all([
    rows(
      "select * from campus.responses where language=$1 and day<=$2 order by day",
      [lang, day],
    ) as Promise<Publication[]>,
    rows(
      "select id,tags[1] as company,company_id,split_part(labor_title,' · ',2) as project from campus.news where language=$1 and id<=$2 order by id desc",
      [lang, day],
    ),
    scopedRows(
      state?.groupId,
      day,
      lang,
      "select id,company_id,opens,closes,employment_type,salary_min,salary_max,title as copy_key,coalesce(to_jsonb(v)->>('title_'||$1::text),title) as title from campus.vacancies v where opens<=$2",
      [lang, day],
    ) as Promise<(Listing & { copy_key: string })[]>,
    rows(economySQL, [day]) as Promise<Rule[]>,
  ]);
  const people = state
    ? speakers(state.country, publications, state.variant)
    : [];
  const original = state?.countryAt
    ? storySpeakers(state.countryAt, publications, state.variant)
    : [];
  const posts: SocialPost[] = [];
  for (const e of events) {
    const d = Number(e.id);
    const voice = publicComment(d, lang, state?.variant ?? 0, course);
    if (voice)
      posts.push({
        day: d,
        by: voice.name,
        id: voice.leader + "-" + d,
        profile: leaderPath(lang, voice.leader),

        kind: voice.channel,
        role:
          course.editorial?.Leaders?.[voice.leader]?.["role_" + lang] ??
          leaders.find((l) => l.id === voice.leader)?.role[lang],
        body: voice.post,
        postIndex: voice.postIndex,
      });
    const response =
      original.find((p) => p.day === d) ?? people.find((p) => p.day === d);
    if (response?.speaker)
      posts.push({
        day: d,
        by: registryLabel(response.speaker.name, lang),
        id: "person-" + d,
        profile: `/${lang}/politics/persons/${response.speaker.uuid}`,
        kind: t("Блог", "Blog", "博客"),
        topic: response.project,
        body: politicalPost(response, lang),
      });
    if (d % 4 === 0)
      posts.push({
        day: d,
        id: "local-" + d,
        by: t("Жители Катариума", "Local residents", "当地居民"),
        topic: e.project,
        kind: t("Сообщество", "Community", "社区"),
        body: storyPosts[d / 4].residents[
          lang === "ru" ? 0 : lang === "en" ? 1 : 2
        ],
      });
    if (d % 4 === 1)
      posts.push({
        day: d,
        by: e.company,
        id: "company-" + d,
        profile: `/${lang}/labor-market/companies/${e.company_id}`,
        kind: t("Блог компании", "Company blog", "公司博客"),
        topic: e.project,
        body: companyPost(d, lang),
      });
    if (d % 4 === 2) {
      // Existing posts are publication-day copy, not a live vacancy card.
      const job = featuredJob(
        jobs,
        e.company_id,
        d,
        state?.variant ?? 0,
        rules,
      );
      if (job) {
        const start =
          state?.calendarStart ?? (d === 2 ? state?.aventaStart : undefined);
        posts.push({
          day: d,
          by: e.company,
          id: "company-" + d,
          profile: `/${lang}/labor-market/companies/${e.company_id}`,
          kind: t("Блог компании", "Company blog", "公司博客"),

          jobId: job.id,
          body:
            (start &&
              recruitmentCopy(
                jobs.find((j) => j.id === job.id)!.copy_key,
                lang,
                { start, closes: job.closes },
              )) ||
            t(
              `Принимаем отклики на вакансию «${job.title}». Зарплата от ${job.salary_min} до ${job.salary_max} KAT.`,
              `We’re accepting applications for the position of ${job.title}. Pay ranges from ${job.salary_min} to ${job.salary_max} KAT.`,
              `正在招聘${job.title}，薪资为 ${job.salary_min} 至 ${job.salary_max} KAT。`,
            ),
        });
      }
    }
  }
  const eventsByDay = new Map(events.map((e) => [Number(e.id), e]));
  const mark =
    state?.aventaStart && day >= 2
      ? crewPost(lang, jobs, [], course)
      : undefined;
  const archivedPilot =
    state?.calendarStart && day > 10
      ? editPilot(
          posts.filter((p) => p.day <= 10),
          lang,
          10,
          state.variant,
          mark,
          course,
        )
      : undefined;
  const oldPost = post ?? profileOf ?? origin;
  if (
    state?.calendarStart &&
    (day <= 10 || (oldPost && archivedPilot?.some((p) => p.id === oldPost)))
  )
    return (
      <SocialFeed
        editorial={course.editorial}
        {...{
          day,
          lang,
          posts:
            archivedPilot ??
            editPilot(posts, lang, day, state.variant, mark, course),
          post,
          author,
          profileOf,
          origin,
          feed,
        }}
        start={state.calendarStart}
        country={state.country}
        countryAt={state.countryAt}
        events={eventsByDay}
      />
    );
  // Keep the first case available after the ten-day media preview ends.
  const archive =
    archivedPilot ??
    (state?.aventaStart
      ? editPilot(
          posts.filter((p) => p.day <= 4),
          lang,
          Math.min(day, 8),
          state.variant,
          mark,
          { ...course, rendered: undefined },
        )
      : []);
  const published: SocialPost[] = archive.length
    ? [
        ...posts.filter((p) => p.day > (archivedPilot ? 10 : 4)),
        ...archive,
      ].sort((a, b) => b.day - a.day)
    : posts;
  if (course.rendered) {
    const { applyPosts } = await import("@/lib/server/course-delivery");
    applyPosts(published, course, lang, day);
  }
  const visible = post ? published.filter((p) => p.id === post) : published;
  if (post && !visible.length) notFound();
  return (
    <>
      <NewsNavbar locale={lang} day={state?.groupDay ?? day} />
      <section className="mx-auto max-w-3xl space-y-5">
        {post ? (
          <Link
            href={`/${lang}/news/social#${post}`}
            className="inline-flex gap-2 items-center text-sm font-medium hover:underline"
          >
            <ArrowLeft size={16} />
            {t("К блогам и соцсетям", "Back to posts", "返回社交动态")}
          </Link>
        ) : (
          <h1 className="text-3xl font-bold">
            {t("Блоги и соцсети", "Blogs and social media", "博客与社交媒体")}
          </h1>
        )}
        {state?.groupDay && !post && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 text-sm">
            <p>
              {t(
                "Весь семестр · дни 1–180",
                "Full semester · days 1–180",
                "整个学期 · 第 1–180 天",
              )}{" "}
              · {published.length} {t("публикаций", "posts", "条帖子")}
            </p>
            <div className="flex flex-wrap gap-2">
              {[1, state.groupDay, 180]
                .filter((n, i, a) => a.indexOf(n) === i)
                .map((n) => {
                  const entry = visible.find((v) => v.day === n);
                  return (
                    entry && (
                      <a
                        key={n}
                        href={"#" + entry.id}
                        className="rounded-md border px-3 py-2 hover:bg-muted"
                      >
                        {t("День", "Day", "天")} {n}
                      </a>
                    )
                  );
                })}
            </div>
          </div>
        )}
        {visible.map((p) => {
          const author = (
            <>
              <span
                aria-hidden
                className="grid size-11 shrink-0 place-items-center rounded-full bg-muted font-semibold"
              >
                {p.by.slice(0, 1)}
              </span>
              <span>
                <span className="flex items-center gap-1 font-semibold">
                  {p.by}
                  {p.profile && (
                    <ArrowUpRight
                      size={16}
                      className="text-teal-700 dark:text-teal-300"
                    />
                  )}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {[p.role, p.kind].filter(Boolean).join(" · ")}
                </span>
              </span>
            </>
          );
          const detail = `/${lang}/news/social?post=${p.id}`;
          const title = p.topic ?? t("Публикация", "Post", "帖子");
          const event = eventsByDay.get(p.authorDay ?? p.day);
          const text =
            !post && p.body.length > 220
              ? p.body
                  .slice(0, 215)
                  .replace(lang === "zh" ? /$/ : /\s+\S*$/u, "") + "…"
              : p.body;
          const content = (
            <>
              <CatalogImage src={socialPhoto(course.editorial, p)} />
              {p.topic && <h2 className="font-semibold text-xl">{title}</h2>}
              <p className="whitespace-pre-line leading-7">
                {event?.company &&
                event.company_id &&
                text.includes(event.company)
                  ? text.split(event.company).map((part, i) => (
                      <span key={i}>
                        {i > 0 && (
                          <Link
                            href={`/${lang}/labor-market/companies/${event.company_id}?post=${p.id}${post ? "" : "&feed=1"}`}
                            className="relative z-10 text-teal-800 dark:text-teal-300 underline underline-offset-4"
                          >
                            {event.company}
                          </Link>
                        )}
                        {part}
                      </span>
                    ))
                  : text}
              </p>
            </>
          );
          return (
            <article
              id={p.id}
              data-day={p.day}
              key={p.id}
              className="scroll-mt-6 rounded-2xl border bg-card shadow-sm target:ring-2 target:ring-teal-600/40"
            >
              <header className="flex items-center justify-between gap-3 px-6 pt-5">
                {p.profile ? (
                  <Link
                    className="inline-flex items-center gap-3 hover:text-teal-700 dark:hover:text-teal-300"
                    href={p.profile + "?post=" + p.id + (post ? "" : "&feed=1")}
                  >
                    {author}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3">{author}</div>
                )}
                <span className="text-sm text-muted-foreground">
                  {state?.aventaStart && (p.clock || state.groupDay)
                    ? calendarLabel(courseDate(state.aventaStart, p.day), lang)
                    : t("День " + p.day, "Day " + p.day, "第" + p.day + "天")}
                </span>
              </header>
              {post ? (
                <div className="p-6 space-y-3">
                  <h1 className="sr-only">
                    {title} · {p.by}
                  </h1>
                  {content}
                </div>
              ) : (
                <div className="relative p-6 space-y-3">
                  {content}
                  <Link
                    prefetch={false}
                    href={detail}
                    className="group block after:absolute after:inset-0"
                    aria-label={
                      t("Открыть публикацию", "Open post", "查看帖子") +
                      " · " +
                      p.by
                    }
                  >
                    <span className="inline-block text-sm font-medium text-teal-800 dark:text-teal-300 group-hover:underline underline-offset-4">
                      {t("Открыть публикацию", "Open post", "查看帖子")} →
                    </span>
                  </Link>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </>
  );
}
