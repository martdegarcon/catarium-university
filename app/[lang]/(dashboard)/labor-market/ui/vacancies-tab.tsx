"use client";
import { useUiText } from "@/hooks/use-ui-text";

import { useListSuffix, usePageNumber } from "@/hooks/use-list-filters";

import { useState, useCallback } from "react";
import { useVacancies } from "../model/useVacancies";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import type { Vacancy } from "../model/types";
import { VacancyCard } from "@/components/features/labor-market/vacancy-card";
import { VacancyFilters } from "@/components/features/labor-market/vacancy-filters";
import { VacanciesTabSkeleton } from "@/components/features/labor-market/labor-market-skeleton";
import { formatCurrencyRange } from "@/components/features/labor-market/currency-utils";
import { translateEmploymentType } from "@/components/features/labor-market/employment-type-utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type VacanciesTabProps = {
  locale: Locale;
  dictionary: Dictionary;
};

const VACANCIES_PER_PAGE = 10;

export function VacanciesTab({ locale, dictionary }: VacanciesTabProps) {
  const ui = useUiText();

  const { vacancies, isLoading, error, archive } = useVacancies(locale);
  const [selectedVacancyId, setSelectedVacancyId] = useState<string | null>(
    null,
  );
  const [filteredVacancies, setFilteredVacancies] =
    useState<Vacancy[]>(vacancies);
  const [pageNumber, setCurrentPage] = usePageNumber("page", 1);
  const suffix = useListSuffix();

  const applyFilter = useCallback((values: Vacancy[]) => {
    setFilteredVacancies(values);
  }, []);

  // Пагинация
  const totalPages = Math.ceil(filteredVacancies.length / VACANCIES_PER_PAGE);
  const currentPage = Math.min(pageNumber, Math.max(1, totalPages));
  const startIndex = (currentPage - 1) * VACANCIES_PER_PAGE;
  const endIndex = startIndex + VACANCIES_PER_PAGE;
  const paginatedVacancies = filteredVacancies.slice(startIndex, endIndex);

  const selectedVacancy = paginatedVacancies.find(
    (v) => v.id === selectedVacancyId,
  );

  if (isLoading) {
    return <VacanciesTabSkeleton />;
  }

  if (error) {
    return (
      <div className="w-full rounded-lg border border-destructive p-6 text-center text-sm text-destructive">
        {dictionary.pages.laborMarket.error}
      </div>
    );
  }

  if (vacancies.length === 0) {
    return (
      <div className="w-full rounded-lg border p-6 text-center text-sm text-muted-foreground">
        {dictionary.pages.laborMarket.emptyState.noVacancies}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {archive && (
        <Button asChild variant="outline">
          <Link href={`/${locale}/labor-market/archive`}>
            {locale === "ru"
              ? "Архив вакансий"
              : locale === "zh"
                ? "招聘档案"
                : "Vacancy archive"}
          </Link>
        </Button>
      )}
      {/* Фильтры */}
      <VacancyFilters
        vacancies={vacancies}
        onFiltered={applyFilter}
        dictionary={dictionary}
        locale={locale}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Список вакансий */}
        <div className="lg:col-span-2 space-y-4">
          {filteredVacancies.length === 0 ? (
            <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
              {ui("Вакансии не найдены", "No vacancies found", "未找到职位")}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  {ui("Найдено вакансий:", "Vacancies found", "找到的职位")}{" "}
                  <span className="font-bold text-foreground">
                    {filteredVacancies.length}
                  </span>
                  {filteredVacancies.length !== vacancies.length && (
                    <span className="ml-2 text-muted-foreground">
                      {ui("(из", "(out of", "（共")} {vacancies.length}{" "}
                      {ui("всего)", "total)", "个）")}
                    </span>
                  )}
                </p>
              </div>

              {/* Список вакансий на текущей странице */}
              <div className="space-y-4">
                {paginatedVacancies.map((vacancy) => (
                  <VacancyCard
                    key={vacancy.id}
                    vacancy={vacancy}
                    locale={locale}
                    dictionary={dictionary}
                    onClick={() =>
                      setSelectedVacancyId(
                        selectedVacancyId === vacancy.id ? null : vacancy.id,
                      )
                    }
                    selected={selectedVacancy?.id === vacancy.id}
                  />
                ))}
              </div>

              {/* Пагинация */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    {ui("Назад", "Previous", "上一页")}
                  </Button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => {
                        // Показываем только текущую страницу и соседние
                        if (
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 1 && page <= currentPage + 1)
                        ) {
                          return (
                            <Button
                              key={page}
                              variant={
                                currentPage === page ? "default" : "outline"
                              }
                              size="sm"
                              onClick={() => setCurrentPage(page)}
                            >
                              {page}
                            </Button>
                          );
                        } else if (
                          page === currentPage - 2 ||
                          page === currentPage + 2
                        ) {
                          return <span key={page}>...</span>;
                        }
                        return null;
                      },
                    )}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCurrentPage(Math.min(totalPages, currentPage + 1))
                    }
                    disabled={currentPage === totalPages}
                  >
                    {ui("Вперед", "Next", "下一页")}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Боковая панель с деталями */}
        {selectedVacancy && (
          <div className="lg:col-span-1">
            <div className="sticky top-4 rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6 space-y-6 shadow-lg shadow-black/5">
              <div>
                <h2 className="text-xl font-bold mb-2">
                  {selectedVacancy.title}
                </h2>
                <Link
                  className="inline-block py-2 underline"
                  href={`/${locale}/labor-market/vacancies/${selectedVacancy.id}${suffix ? "?" + suffix.slice(1) : ""}`}
                >
                  {dictionary.pages.politics.labels.viewDetails}
                </Link>
                {selectedVacancy.company && (
                  <p className="text-muted-foreground">
                    {selectedVacancy.company.name}
                  </p>
                )}
              </div>

              {selectedVacancy.salary_min && selectedVacancy.salary_max && (
                <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4 shadow-md">
                  <h3 className="font-semibold mb-2 text-muted-foreground">
                    {dictionary.pages.laborMarket.labels.salary}
                  </h3>
                  <p className="text-xl font-bold text-foreground">
                    {formatCurrencyRange(
                      selectedVacancy.salary_min,
                      selectedVacancy.salary_max,
                      locale,
                    )}
                  </p>
                </div>
              )}

              {selectedVacancy.location && (
                <div>
                  <h3 className="font-semibold mb-2">
                    {dictionary.pages.laborMarket.labels.location}
                  </h3>
                  <p>{selectedVacancy.location}</p>
                </div>
              )}

              {selectedVacancy.employment_type && (
                <div>
                  <h3 className="font-semibold mb-2">
                    {dictionary.pages.laborMarket.labels.employmentType}
                  </h3>
                  <p>
                    {translateEmploymentType(
                      selectedVacancy.employment_type,
                      dictionary,
                    )}
                  </p>
                </div>
              )}

              {selectedVacancy.description && (
                <div>
                  <h3 className="font-semibold mb-2">
                    {dictionary.pages.laborMarket.labels.requirements}
                  </h3>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {selectedVacancy.description}
                  </p>
                </div>
              )}

              {selectedVacancy.company && (
                <div className="pt-4 border-t border-border/50">
                  <h3 className="font-semibold mb-3">
                    {dictionary.pages.laborMarket.labels.companyOverview}
                  </h3>
                  <div className="space-y-2 text-sm">
                    {selectedVacancy.company.employee_count && (
                      <div>
                        <span className="text-muted-foreground">
                          {dictionary.pages.laborMarket.labels.employeeCount}:
                        </span>
                        <span className="ml-2">
                          {new Intl.NumberFormat("ru-RU").format(
                            selectedVacancy.company.employee_count,
                          )}
                        </span>
                      </div>
                    )}
                    {selectedVacancy.company.founded_year && (
                      <div>
                        <span className="text-muted-foreground">
                          {dictionary.pages.laborMarket.labels.foundedYear}:
                        </span>
                        <span className="ml-2">
                          {selectedVacancy.company.founded_year}
                        </span>
                      </div>
                    )}
                    {selectedVacancy.company.description && (
                      <p className="text-muted-foreground text-xs line-clamp-3">
                        {selectedVacancy.company.description}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
