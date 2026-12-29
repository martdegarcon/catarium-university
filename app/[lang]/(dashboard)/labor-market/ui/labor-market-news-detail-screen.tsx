"use client";
import { useUiText } from "@/hooks/use-ui-text";

import { CatalogImage } from "@/components/features/catalog-image";
import { useListSuffix } from "@/hooks/use-list-filters";
import { Story } from "@/components/features/news/story";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NewsDetailSkeleton } from "@/components/features/news/news-detail-skeleton";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import type { LaborMarketNews } from "../model/types";

type LaborMarketNewsDetailScreenProps = {
  locale: Locale;
  dictionary: Dictionary;
  newsId: string;
};

async function fetchLaborMarketNewsDetail(
  newsId: string,
  locale: Locale,
): Promise<LaborMarketNews> {
  const res = await fetch(`/api/labor-market/news/${newsId}?locale=${locale}`);
  if (!res.ok) {
    throw new Error("Ошибка при загрузке новости");
  }
  return res.json();
}

export function LaborMarketNewsDetailScreen({
  locale,
  dictionary,
  newsId,
}: LaborMarketNewsDetailScreenProps) {
  const ui = useUiText();

  const suffix = useListSuffix();
  const router = useRouter();
  const params = useParams();
  const lang = (params?.lang as Locale) || locale;

  const {
    data: news,
    isLoading,
    error,
  } = useQuery<LaborMarketNews, Error>({
    queryKey: ["laborMarketNews", "detail", newsId, locale],
    queryFn: () => fetchLaborMarketNewsDetail(newsId, locale),
    staleTime: 0,
    refetchInterval: 30000,
  });

  const localeMap: Record<Locale, string> = {
    ru: "ru-RU",
    en: "en-US",
    zh: "zh-CN",
  };

  if (isLoading) {
    return <NewsDetailSkeleton />;
  }

  if (error || !news) {
    return (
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
          {dictionary.pages.laborMarket.error ||
            ui(
              "Ошибка при загрузке новости",
              "Could not load article",
              "无法加载新闻",
            )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Кнопка "Назад" */}
      <Link href={`/${lang}/labor-market?tab=news${suffix}`}>
        <Button variant="outline" className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {dictionary.pages.news.labels?.back ||
            ui("Назад к новостям", "Back to news", "返回新闻")}
        </Button>
      </Link>

      {/* Заголовок */}
      <CatalogImage
        src={news.image_url?.startsWith("/image/") ? undefined : news.image_url}
      />
      <h1 className="text-4xl font-bold">{news.title}</h1>

      {/* Метаинформация */}
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground border-b pb-4">
        {news.category && (
          <span
            className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium text-white backdrop-blur-sm"
            style={{ backgroundColor: "#1F299C" }}
          >
            {news.category}
          </span>
        )}
        <span>
          {new Date(news.published_at).toLocaleDateString(localeMap[locale], {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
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

      {/* Контент */}
      <div className="prose prose-lg dark:prose-invert max-w-none">
        <p className="text-base leading-relaxed whitespace-pre-wrap">
          {news.content}
        </p>
        <Story news={news} locale={locale} />
      </div>

      {/* Теги (если есть) */}
      {news.tags && news.tags.length > 0 && (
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
  );
}
