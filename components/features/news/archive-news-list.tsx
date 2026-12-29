"use client";
import { useUiText } from "@/hooks/use-ui-text";

import { Button } from "@/components/ui/button";
import type { NewsItem } from "@/app/[lang]/(dashboard)/news/model/types";
import type { Locale } from "@/app/[lang]/dictionaries";
import type { Dictionary } from "@/types/dictionary";
import { NewsCard } from "./news-card";

type ArchiveNewsListProps = {
  archiveNews: NewsItem[];
  locale: Locale;
  dictionary: Dictionary;
  hasMoreArchive?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
};

export function ArchiveNewsList({
  archiveNews,
  locale,
  dictionary,
  hasMoreArchive = false,
  isLoadingMore = false,
  onLoadMore,
}: ArchiveNewsListProps) {
  const ui = useUiText();

  if (archiveNews.length === 0) return null;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">
        {dictionary.pages.news.labels?.archiveNews ||
          ui("Архив новостей", "News archive", "新闻档案")}
      </h2>

      <div className="grid gap-4">
        {archiveNews.map((item) => (
          <NewsCard
            key={item.id}
            item={item}
            locale={locale}
            dictionary={dictionary}
            variant="archive"
          />
        ))}
      </div>

      {hasMoreArchive && onLoadMore && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="min-w-[200px]"
          >
            {isLoadingMore
              ? dictionary.pages.news.loading ||
                ui("Загрузка...", "Loading…", "正在加载…")
              : dictionary.pages.news.labels?.showMore ||
                ui("Показать еще", "Show more", "显示更多")}
          </Button>
        </div>
      )}
    </div>
  );
}
