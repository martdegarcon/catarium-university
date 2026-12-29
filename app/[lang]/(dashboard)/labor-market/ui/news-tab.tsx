"use client";
import { CourseDate } from "@/components/features/course-date";
import { publicationSearch } from "@/components/features/news/search";
import { Search } from "@/components/features/news/story";
import {
  useTextFilter,
  usePageNumber,
  useListSuffix,
} from "@/hooks/use-list-filters";

import Link from "next/link";
import { useLaborMarketNews } from "../model/useLaborMarketNews";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";

type NewsTabProps = {
  locale: Locale;
  dictionary: Dictionary;
};

const localeMap: Record<Locale, string> = {
  ru: "ru-RU",
  en: "en-US",
  zh: "zh-CN",
};

export function NewsTab({ locale, dictionary }: NewsTabProps) {
  const { news, isLoading, error } = useLaborMarketNews(locale);

  const [query, setQuery] = useTextFilter("q");
  const [limit, setLimit] = usePageNumber("limit", 12);
  const suffix = useListSuffix();
  const filtered = news.filter(publicationSearch(query));
  if (isLoading) {
    return (
      <div className="w-full animate-pulse rounded-lg border p-6 text-center text-sm text-muted-foreground">
        {dictionary.pages.laborMarket.loading}
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full rounded-lg border border-destructive p-6 text-center text-sm text-destructive">
        {dictionary.pages.laborMarket.error}
      </div>
    );
  }

  if (news.length === 0) {
    return (
      <div className="w-full rounded-lg border p-6 text-center text-sm text-muted-foreground">
        {dictionary.pages.laborMarket.emptyState.noNews}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Search
        locale={locale}
        value={query}
        onChange={(q) => {
          setQuery(q);
          setLimit(12);
        }}
      />
      {filtered.length === 0 && (
        <p>{dictionary.pages.laborMarket.emptyState.noNews}</p>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.slice(0, limit).map((item) => (
          <Link
            key={item.id}
            href={`/${locale}/labor-market/news/${item.id}${suffix ? "?" + suffix.slice(1) : ""}`}
            className="group overflow-hidden rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex flex-wrap justify-between gap-2 bg-teal-50 text-teal-900 dark:bg-teal-950 dark:text-teal-100 px-5 py-3 text-sm font-medium">
              <span>
                <CourseDate
                  lang={locale}
                  day={item.day_number ?? 1}
                  prefix={{ ru: "День", en: "Day", zh: "教学日" }[locale]}
                />{" "}
              </span>
              <span>{item.category}</span>
            </div>
            <div className="p-5 space-y-3">
              <h3 className="text-lg font-semibold leading-tight text-foreground">
                {item.title}
              </h3>
              <p className="line-clamp-3 text-sm text-muted-foreground leading-relaxed">
                {item.content}
              </p>
              {item.bulletin && (
                <p className="mt-2 text-sm leading-relaxed">{item.bulletin}</p>
              )}
              <div className="flex items-center justify-between gap-4 pt-2 border-t text-xs text-muted-foreground">
                <span>
                  {new Date(item.published_at).toLocaleDateString(
                    localeMap[locale],
                    {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    },
                  )}
                </span>
                {item.reading_time && <span>{item.reading_time}</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
      {filtered.length > limit && (
        <button
          className="rounded-lg border px-4 py-2"
          onClick={() => setLimit(limit + 12)}
        >
          {{ ru: "Показать ещё", en: "Load more", zh: "加载更多" }[locale]}
        </button>
      )}
    </div>
  );
}
