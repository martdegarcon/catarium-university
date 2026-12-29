"use client";
import { registryLabel } from "@/lib/registry-label";
import { useUiText } from "@/hooks/use-ui-text";

import { CatalogImage } from "@/components/features/catalog-image";
import { useCalendar } from "@/components/features/course-date";
import { calendarLabel } from "@/lib/course-calendar";
import { useSession } from "next-auth/react";
import { EventDiscussion } from "@/components/features/event-discussion";
import { Consequences } from "@/components/features/consequences";
import { leaderPath } from "@/lib/opinion-leaders";
import { Story } from "@/components/features/news/story";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NewsNavbar } from "@/components/features/news/navbar";
import { NewsDetailSkeleton } from "@/components/features/news/news-detail-skeleton";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import type { NewsItem } from "../model/types";

type NewsDetailScreenProps = {
  locale: Locale;
  dictionary: Dictionary;
  newsId: number;
};

async function fetchNewsDetail(
  newsId: number,
  locale: Locale,
): Promise<NewsItem> {
  const res = await fetch(`/api/news/${newsId}?locale=${locale}`);
  if (!res.ok) {
    throw new Error("Ошибка при загрузке новости");
  }
  return res.json();
}

export function NewsDetailScreen({
  locale,
  dictionary,
  newsId,
}: NewsDetailScreenProps) {
  const ui = useUiText();

  const calendar = useCalendar();
  const teacher = useSession().data?.user.role === "teacher";
  const router = useRouter();
  const search = useSearchParams();
  const back = new URLSearchParams(search.toString());
  back.delete("desk");
  back.delete("source");
  const params = useParams();
  const lang = (params?.lang as Locale) || locale;

  const {
    data: news,
    isLoading,
    error,
  } = useQuery<NewsItem, Error>({
    queryKey: ["news", "detail", newsId, locale],
    queryFn: () => fetchNewsDetail(newsId, locale),
    staleTime: 0,
    refetchInterval: 30000,
  });

  const localeMap: Record<Locale, string> = {
    ru: "ru-RU",
    en: "en-US",
    zh: "zh-CN",
  };

  if (isLoading) {
    return (
      <>
        <NewsNavbar locale={locale} />
        <NewsDetailSkeleton />
      </>
    );
  }

  if (error || !news) {
    return (
      <>
        <NewsNavbar locale={locale} day={news?.currentDay} />
        <div className="w-full space-y-4">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {dictionary.pages.news.labels?.back || ui("Назад", "Back", "返回")}
          </Button>
          <div className="rounded-lg border border-destructive p-6 text-center text-sm text-destructive">
            {dictionary.pages.news.error ||
              ui(
                "Ошибка при загрузке новости",
                "Could not load article",
                "无法加载新闻",
              )}
          </div>
        </div>
      </>
    );
  }

  const text = {
    ru: ["День", "Сюжет", "Вопрос для анализа", "Общий факт"],
    en: ["Day", "Story", "Discussion question", "Shared fact"],
    zh: ["教学日", "专题", "讨论问题", "共同事实"],
  }[locale];
  return (
    <>
      <NewsNavbar locale={locale} day={news?.currentDay} />
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
          href={`/${lang}/news${back.size ? "?" + back : ""}#article-${newsId}`}
        >
          <ArrowLeft size={16} />
          {
            { ru: "К новостной ленте", en: "Back to news", zh: "返回新闻动态" }[
              locale
            ]
          }
        </Link>
        <div className="flex flex-wrap gap-3 items-center">
          <span className="text-muted-foreground text-sm">
            {!calendar && (
              <>
                {text[0]} {news.day_number}{" "}
              </>
            )}
            {teacher && news.story && (
              <>
                {" "}
                · {text[1]} {news.story}
              </>
            )}
          </span>
        </div>
        <CatalogImage
          src={
            news.image_url?.startsWith("/image/") ? undefined : news.image_url
          }
        />
        <h1 className="text-4xl font-bold">{news.title}</h1>

        {/* Метаинформация */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground border-b pb-4">
          {news.category && (
            <span className="inline-flex items-center rounded-md bg-blue-100 dark:bg-blue-900/30 px-2 py-1 text-xs font-medium text-blue-800 dark:text-blue-200">
              {news.category}
            </span>
          )}
          <span>
            {calendar
              ? calendarLabel(news.published_at, locale, true)
              : new Date(news.published_at).toLocaleDateString(
                  localeMap[locale],
                  {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  },
                )}
          </span>
          {news.author && (
            <span>
              {dictionary.pages.news.labels?.author ||
                ui("Автор", "Author", "作者")}
              : {news.author}
            </span>
          )}
          {news.reading_time && (
            <span>
              {dictionary.pages.news.labels?.readingTime ||
                ui("Время чтения", "Reading time", "阅读时间")}
              : {news.reading_time}
            </span>
          )}
        </div>

        <article className="max-w-3xl text-lg leading-relaxed whitespace-pre-wrap">
          {news.mention
            ? news.content.split(news.mention.name).map((part, i) => (
                <span key={i}>
                  {i > 0 && (
                    <Link
                      className="text-teal-800 dark:text-teal-300 underline underline-offset-4"
                      href={`/${locale}/labor-market/companies/${news.mention!.id}?article=${newsId}`}
                    >
                      {registryLabel(news.mention!.name, locale)}
                    </Link>
                  )}
                  {part}
                </span>
              ))
            : news.content}
        </article>
        {news.voices && (
          <div className="my-6 space-y-5">
            <h2 className="text-xl font-semibold">
              {
                { ru: "Комментарии к статье", en: "Comments", zh: "报道评论" }[
                  locale
                ]
              }
            </h2>
            <blockquote className="border-l-2 pl-4 leading-relaxed">
              <p>{news.voices.comment}</p>
              <footer className="mt-1 text-sm text-muted-foreground">
                {news.voices.expert}
              </footer>
            </blockquote>
            <blockquote className="border-l-2 pl-4 leading-relaxed">
              <p>{news.voices.quote}</p>
              <footer className="mt-1 text-sm">
                <Link
                  className="underline underline-offset-4"
                  href={
                    calendar
                      ? "/" +
                        locale +
                        "/news/social?author=" +
                        news.voices.leader +
                        "&origin=" +
                        news.voices.leader +
                        "-" +
                        newsId +
                        "&feed=article"
                      : leaderPath(locale, news.voices.leader) +
                        "?article=" +
                        newsId
                  }
                >
                  {registryLabel(news.voices.name, locale)}
                </Link>
              </footer>
            </blockquote>
          </div>
        )}
        {news.comments?.map((c) => (
          <blockquote className="border-l-2 pl-4 leading-relaxed" key={c.id}>
            <p>{c.text}</p>
            <footer className="mt-1 text-sm">
              {c.leader ? (
                <Link className="underline" href={leaderPath(locale, c.leader)}>
                  {c.author}
                </Link>
              ) : (
                c.author
              )}
            </footer>
          </blockquote>
        ))}
        {teacher &&
          news.editorialSources?.map((r, i) => (
            <details className="rounded-xl border p-4 space-y-2" key={i}>
              <summary className="cursor-pointer">
                {r.outlet} · {r.author}
              </summary>
              <h3 className="font-semibold">{r.title}</h3>
              <p>{r.content}</p>
              <p>{r.focus}</p>
              <p>{r.evidence}</p>
              <p>{r.question}</p>
            </details>
          ))}
        {teacher && <Story news={news} locale={locale} />}
        {teacher && news.story && (
          <section className="space-y-4 border-t pt-6">
            <div className="rounded-xl bg-muted p-5">
              <strong>{text[3]}</strong>
              <p className="mt-1">{news.evidence}</p>
            </div>
            <div className="border-l-4 border-teal-600 pl-4 py-1">
              <strong>{text[2]}</strong>
              <p>{news.question}</p>
            </div>
          </section>
        )}
        {newsId <= 180 && (
          <>
            <div id="discussion" className="scroll-mt-24 empty:hidden">
              <EventDiscussion
                key={newsId}
                day={news.day_number ?? newsId}
                locale={locale}
              />
            </div>
            <Consequences scope="article" id={newsId} locale={locale} />
          </>
        )}

        {/* Теги (если есть) */}
        {teacher && news.tags && news.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-4 border-t">
            {news.tags.map((tag, index) => (
              <span
                key={index}
                className="inline-flex items-center rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-1 text-xs font-medium text-gray-800 dark:text-gray-200"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
