"use client";
import { useUiText } from "@/hooks/use-ui-text";

import { useTextFilter } from "@/hooks/use-list-filters";

import { useMemo, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X, ArrowUpDown } from "lucide-react";
import type { Company } from "@/app/[lang]/(dashboard)/labor-market/model/types";
import type { Dictionary } from "@/types/dictionary";

type CompanyFiltersProps = {
  companies: Company[];
  onFiltered: (filtered: Company[]) => void;
  dictionary: Dictionary;
};

export function CompanyFilters({ companies, onFiltered }: CompanyFiltersProps) {
  const ui = useUiText();

  const [searchQuery, setSearchQuery] = useTextFilter("q");
  const [sortOrder, setSortOrder] = useTextFilter("sort");

  // Фильтрация и сортировка
  const filteredCompanies = useMemo(() => {
    let filtered = [...companies];

    // Поиск по названию
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      filtered = filtered.filter(
        (company) =>
          company.name.toLowerCase().includes(query) ||
          company.description?.toLowerCase().includes(query),
      );
    }

    // Сортировка по средней зарплате
    if (sortOrder === "lowest" || sortOrder === "highest") {
      filtered = filtered.filter(
        (company) =>
          company.average_salary !== null &&
          company.average_salary !== undefined,
      );

      filtered.sort((a, b) => {
        const salaryA = a.average_salary || 0;
        const salaryB = b.average_salary || 0;

        if (sortOrder === "lowest") {
          return salaryA - salaryB;
        } else {
          return salaryB - salaryA;
        }
      });
    }

    return filtered;
  }, [companies, searchQuery, sortOrder]);

  // Передаем отфильтрованные компании родителю
  useEffect(() => {
    onFiltered(filteredCompanies);
  }, [filteredCompanies, onFiltered]);

  const clearFilters = () => {
    setSearchQuery("");
    setSortOrder(null);
  };

  const hasActiveFilters = searchQuery || sortOrder;

  return (
    <div className="space-y-4">
      {/* Поиск */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
        <Input
          placeholder={ui(
            "Поиск по названию компании...",
            "Search by company name…",
            "按公司名称搜索…",
          )}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 pr-10 border-border/50 bg-muted/40 backdrop-blur-xl"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Сортировка по зарплате */}
      <div className="flex items-center gap-2">
        <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium">
          {ui(
            "Сортировка по средней зарплате:",
            "Sort by average pay",
            "按平均薪资排序",
          )}
        </span>
        <div className="flex gap-2">
          <Button
            variant={sortOrder === "lowest" ? "default" : "outline"}
            size="sm"
            onClick={() =>
              setSortOrder(sortOrder === "lowest" ? null : "lowest")
            }
          >
            {ui("От самой низкой", "Lowest first", "从低到高")}
          </Button>
          <Button
            variant={sortOrder === "highest" ? "default" : "outline"}
            size="sm"
            onClick={() =>
              setSortOrder(sortOrder === "highest" ? null : "highest")
            }
          >
            {ui("От самой высокой", "Highest first", "从高到低")}
          </Button>
        </div>
      </div>

      {/* Кнопка очистки фильтров */}
      {hasActiveFilters && (
        <Button variant="outline" onClick={clearFilters} size="sm">
          <X className="mr-2 h-4 w-4" />
          {ui("Очистить фильтры", "Clear filters", "清除筛选")}
        </Button>
      )}
    </div>
  );
}
