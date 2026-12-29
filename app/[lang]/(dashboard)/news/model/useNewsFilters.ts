"use client";

import { useMemo } from "react";
import type { NewsItem } from "./types";
import type { TabCategory } from "@/components/features/news/utils";
import {
  createCategoryMapping,
  getNewsCategory,
} from "@/components/features/news/utils";
import type { Dictionary } from "@/types/dictionary";

type UseNewsFiltersProps = {
  data: NewsItem[];
  selectedTab: TabCategory;

  loadedArchive: number;
  dictionary: Dictionary;
};

export function useNewsFilters({
  data,
  selectedTab,

  loadedArchive,
  dictionary,
}: UseNewsFiltersProps) {
  const categoryMapping = useMemo(
    () => createCategoryMapping(dictionary),
    [dictionary],
  );

  const filtered = data.filter(
    (item) =>
      selectedTab === "all" ||
      getNewsCategory(item, categoryMapping) === selectedTab,
  );
  const archive = filtered.filter((item) => !item.is_hot);
  return {
    hotNews: filtered.filter((item) => item.is_hot),
    archiveNews: archive.slice(0, loadedArchive),
    hasMoreArchive: loadedArchive < archive.length,
  };
}
