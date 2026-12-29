"use client";
import { useCalendar } from "../course-date";
import { calendarLabel } from "@/lib/course-calendar";

import { useSearchParams } from "next/navigation";
import Link from "next/link";

import type { NewsItem } from "@/app/[lang]/(dashboard)/news/model/types";
import type { Locale } from "@/app/[lang]/dictionaries";
import type { Dictionary } from "@/types/dictionary";
import { localeMap } from "./utils";

type NewsCardProps = {
  item: NewsItem;
  locale: Locale;
  dictionary: Dictionary;
  variant?: "hot" | "archive";
};

export function NewsCard({
  item,
  locale,
  dictionary,
  variant = "archive",
}: NewsCardProps) {
  const params = new URLSearchParams(useSearchParams().toString());
  params.delete("desk");
  params.delete("source");
  const isHot = variant === "hot";

  const cardClasses = isHot
    ? "block rounded-lg border-2 border-teal-700 bg-card p-6 hover:bg-muted transition-colors cursor-pointer"
    : "block rounded-lg border p-4 hover:bg-muted/50 transition-colors cursor-pointer";

  const calendar = useCalendar();
  const titleSize = isHot ? "text-2xl" : "text-lg";
  const contentSize = isHot ? "text-base" : "text-sm";
  const metaSize = isHot ? "text-sm" : "text-xs";

  return (
    <Link
      id={"article-" + item.id}
      href={`/${locale}/news/${item.id}${params.size ? "?" + params : ""}`}
      className={cardClasses}
    >
      <div className="flex gap-4">
        {!calendar && (
          <div className="w-24 shrink-0 rounded-lg self-start py-4 text-center bg-teal-50 text-teal-950 dark:bg-teal-950 dark:text-teal-50">
            <div className="text-sm">
              {{ ru: "День", en: "Day", zh: "教学日" }[locale]}
            </div>
            <div className="text-3xl font-semibold tabular-nums">
              {item.day_number}
            </div>
          </div>
        )}
        {/* Контент справа */}
        <div className="flex-1 space-y-2">
          <h2 className={`${titleSize} font-bold`}>{item.title}</h2>

          <p
            className={`${contentSize} ${isHot ? "leading-relaxed" : "text-muted-foreground leading-relaxed"}`}
          >
            {item.content.length > 125
              ? item.content
                  .slice(0, 125)
                  .replace(locale === "zh" ? /$/ : /\s+\S*$/u, "")
                  .trimEnd() + "…"
              : item.content}
          </p>
          <span className="inline-flex text-sm font-medium text-teal-800 dark:text-teal-300 underline underline-offset-4">
            {
              { ru: "Читать статью", en: "Read article", zh: "阅读全文" }[
                locale
              ]
            }{" "}
            →
          </span>
          {item.bulletin && (
            <p className="mt-2 text-sm leading-relaxed">{item.bulletin}</p>
          )}

          {item.category && (
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center rounded-md bg-blue-100 dark:bg-blue-900/30 px-2 py-1 text-xs font-medium text-blue-800 dark:text-blue-200">
                {item.category}
              </span>
            </div>
          )}

          {item.author && (
            <div>
              <span
                className={`${metaSize} font-semibold text-muted-foreground`}
              >
                {dictionary.pages.news.labels?.author ||
                  { ru: "Автор", en: "Author", zh: "作者" }[locale]}
                :
              </span>
              <span className={`${metaSize} font-medium`}> {item.author}</span>
            </div>
          )}

          <div
            className={`flex items-center gap-4 ${metaSize} text-muted-foreground`}
          >
            <span>
              {calendar
                ? calendarLabel(item.published_at, locale, true)
                : new Date(item.published_at).toLocaleDateString(
                    localeMap[locale],
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    },
                  )}
            </span>
            {item.reading_time && (
              <span>
                {dictionary.pages.news.labels?.readingTime ||
                  { ru: "Время чтения", en: "Reading time", zh: "阅读时长" }[
                    locale
                  ]}
                : {item.reading_time}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
