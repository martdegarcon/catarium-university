"use client";
import { useQuery } from "@tanstack/react-query";
import type { NewsItem } from "./types";
import type { Locale } from "../../../dictionaries";

// Расписание ограничено 180 днями. Получаем только уже открытые записи.
// При смене дня обновляем архив целиком, чтобы не пропустить дни после перерыва.
export function useNews(locale: Locale) {
  const day = useQuery<{
    currentDay: number;
    groupDay?: number;
    revision: number;
    publication: number;
  }>({
    queryKey: ["news", locale, "currentDay"],
    queryFn: async () => {
      const res = await fetch(`/api/news/current-day?locale=${locale}`);
      if (!res.ok) throw Error("News day unavailable");
      return res.json();
    },
    refetchInterval: 30000,
  });
  const feed = useQuery<{
    news: NewsItem[];
    customOnly?: boolean;
    currentDay: number;
    groupDay?: number;
  }>({
    queryKey: [
      "news",
      locale,
      "released",
      day.data?.currentDay,
      day.data?.groupDay,
      day.data?.revision,
      day.data?.publication,
    ],
    enabled: !!day.data,
    queryFn: async () => {
      const res = await fetch(
        `/api/news/initial?locale=${locale}&archiveLimit=12000`,
      );
      if (!res.ok) throw Error("News unavailable");
      return res.json();
    },
    staleTime: Infinity,
  });
  return {
    data: feed.data,
    isLoading: day.isLoading || feed.isLoading,
    error: day.error || feed.error,
  };
}
