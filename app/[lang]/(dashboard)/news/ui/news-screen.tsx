"use client";
import { DiscussionIndex } from "@/components/features/event-discussion";
import { publicationSearch } from "@/components/features/news/search";
import { Search } from "@/components/features/news/story";

import { useSearchParams } from "next/navigation";
import { useNews } from "../model/useNews";
import { useNewsFilters } from "../model/useNewsFilters";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import { NewsNavbar } from "@/components/features/news/navbar";

import { NewsTabs } from "@/components/features/news/news-tabs";
import { HotNewsSection } from "@/components/features/news/hot-news-section";
import { ArchiveNewsList } from "@/components/features/news/archive-news-list";
import { NewsScreenSkeleton } from "@/components/features/news/news-skeleton";
import type { TabCategory } from "@/components/features/news/utils";

type NewsScreenProps = {
  locale: Locale;
  dictionary: Dictionary;
};

const TABS: TabCategory[] = [
  "all",
  "politics",
  "economy",
  "society",
  "technology",
  "culture",
];

export function NewsScreen({ locale, dictionary }: NewsScreenProps) {
  const { data: newsResponse, isLoading, error } = useNews(locale);
  const params = useSearchParams();
  const selectedTab = TABS.find((t) => t === params.get("tab")) ?? "all";
  const query = params.get("q") ?? "";
  const loadedArchive = Math.max(
    10,
    Math.min(12000, Number(params.get("limit")) || 10),
  );
  function change(key: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    next.delete("source");
    next.delete("desk");
    if (key !== "limit") next.delete("limit");
    if (value) next.set(key, value);
    else next.delete(key);
    window.history.replaceState(null, "", "?" + next.toString());
  }
  const setSelectedTab = (tab: TabCategory) => change("tab", tab);
  const data = newsResponse?.news ?? [];
  const match = publicationSearch(query);
  const from = params.get("from") ?? "",
    to = params.get("to") ?? "";
  const first = data.at(-1)?.published_at.slice(0, 10);
  const last = data[0]?.published_at.slice(0, 10);
  const [start, end, reset, noResults, reversed] = {
    ru: [
      "С",
      "По",
      "Сбросить",
      "По вашему запросу ничего не найдено. Попробуйте изменить слова или даты.",
      "Начальная дата должна быть не позже конечной.",
    ],
    en: [
      "From",
      "To",
      "Reset",
      "No matching stories. Try changing the words or dates.",
      "The start date must not be later than the end date.",
    ],
    zh: [
      "起始日期",
      "结束日期",
      "重置",
      "未找到符合条件的报道，请修改搜索词或日期。",
      "开始日期不能晚于结束日期。",
    ],
  }[locale];
  const search = (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-64 flex-1">
          <Search
            locale={locale}
            value={query}
            onChange={(q) => {
              change("q", q);
            }}
          />
        </div>
        {(
          [
            ["from", start, from],
            ["to", end, to],
          ] as const
        ).map(([key, label, value]) => (
          <label
            className="flex items-center gap-2 text-sm text-muted-foreground"
            key={key}
          >
            {label}
            <input
              type="date"
              min={first}
              max={last}
              value={value}
              onChange={(e) => change(key, e.target.value)}
              className="h-9 rounded-lg border bg-background px-2 text-foreground"
            />
          </label>
        ))}
        {(query || from || to || selectedTab !== "all") && (
          <button
            className="inline-flex min-h-9 items-center rounded-lg border px-3 text-sm hover:bg-muted"
            type="button"
            onClick={() =>
              window.history.replaceState(null, "", window.location.pathname)
            }
          >
            {reset}
          </button>
        )}
      </div>
    </div>
  );
  const { hotNews, archiveNews, hasMoreArchive } = useNewsFilters({
    data: data.filter((item) => {
      const date = item.published_at.slice(0, 10);
      return (!from || date >= from) && (!to || date <= to) && match(item);
    }),
    selectedTab,
    loadedArchive,
    dictionary,
  });
  const handleLoadMore = () => change("limit", String(loadedArchive + 10));
  if (isLoading) {
    return (
      <>
        <NewsNavbar
          locale={locale}
          day={newsResponse?.groupDay ?? newsResponse?.currentDay}
        />
        <NewsScreenSkeleton />
      </>
    );
  }

  if (error) {
    return (
      <>
        <NewsNavbar
          locale={locale}
          day={newsResponse?.groupDay ?? newsResponse?.currentDay}
        />
        <div className="w-full rounded-lg border border-destructive p-6 text-center text-sm text-destructive">
          {dictionary.pages.news.error}
        </div>
      </>
    );
  }

  if (!data || data.length === 0) {
    return (
      <>
        <NewsNavbar
          locale={locale}
          day={newsResponse?.groupDay ?? newsResponse?.currentDay}
        />
        <div className="space-y-8">
          <h1 className="text-3xl font-bold">
            {{ ru: "Новостная лента", en: "News feed", zh: "新闻动态" }[locale]}
          </h1>

          <div className="w-full rounded-lg border p-6 text-center text-sm text-muted-foreground">
            {dictionary.pages.news.emptyState?.noNews || "Новостей пока нет"}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <NewsNavbar
        locale={locale}
        day={newsResponse?.groupDay ?? newsResponse?.currentDay}
      />
      <div className="space-y-8">
        <h1 className="text-3xl font-bold">
          {{ ru: "Новостная лента", en: "News feed", zh: "新闻动态" }[locale]}
        </h1>

        {newsResponse?.groupDay && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4 text-sm">
            <span className="mr-auto">
              {
                {
                  ru: "Весь семестр · дни 1–180",
                  en: "Full semester · days 1–180",
                  zh: "整个学期 · 第 1–180 天",
                }[locale]
              }{" "}
              · {data.length}{" "}
              {{ ru: "новостей", en: "articles", zh: "篇新闻" }[locale]}
            </span>
            <button
              type="button"
              className="rounded-md border px-3 py-2 hover:bg-muted"
              onClick={() =>
                change("limit", loadedArchive >= data.length ? "10" : "12000")
              }
            >
              {loadedArchive >= data.length
                ? {
                    ru: "Свернуть архив",
                    en: "Collapse archive",
                    zh: "收起存档",
                  }[locale]
                : {
                    ru: "Показать весь архив",
                    en: "Show full archive",
                    zh: "查看全部存档",
                  }[locale]}
            </button>
          </div>
        )}
        {!newsResponse?.customOnly && <DiscussionIndex locale={locale} />}
        {search}
        <NewsTabs
          tabs={TABS}
          selectedTab={selectedTab}
          onTabChange={setSelectedTab}
          dictionary={dictionary}
        />

        {!hotNews.length && !archiveNews.length && (
          <p
            role="status"
            className="rounded-lg border p-6 text-center text-muted-foreground"
          >
            {from && to && from > to ? reversed : noResults}
          </p>
        )}
        <HotNewsSection
          hotNews={hotNews}
          locale={locale}
          dictionary={dictionary}
        />

        {/* Архивные новости */}
        <ArchiveNewsList
          archiveNews={archiveNews}
          locale={locale}
          dictionary={dictionary}
          hasMoreArchive={hasMoreArchive}
          onLoadMore={handleLoadMore}
        />
      </div>
    </>
  );
}
