"use client";

import Link from "next/link";
import { leaders, leaderTitle, leaderPath } from "@/lib/opinion-leaders";
import { useState } from "react";
import { usePoliticians } from "../model/usePoliticians";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import type { Politician } from "../model/types";
import { PoliticianCardCompact } from "@/components/features/politics/politician-card-compact";
import { PoliticianFilters } from "@/components/features/politics/politician-filters";
import { PoliticiansTabSkeleton } from "@/components/features/politics/politics-skeleton";

type PoliticiansTabProps = {
  locale: Locale;
  dictionary: Dictionary;
};

export function PoliticiansTab({ locale, dictionary }: PoliticiansTabProps) {
  const { politicians, leaders: profiles, isLoading, error } = usePoliticians();
  const [filteredPoliticians, setFilteredPoliticians] =
    useState<Politician[]>(politicians);

  if (isLoading) {
    return <PoliticiansTabSkeleton />;
  }

  if (error) {
    return (
      <div className="w-full rounded-lg border border-destructive p-6 text-center text-sm text-destructive">
        {dictionary.pages.politics.error}
      </div>
    );
  }

  if (politicians.length === 0) {
    return (
      <div className="w-full rounded-lg border border-border/50 bg-muted/50 p-6 text-center text-sm text-muted-foreground">
        {dictionary.pages.politics.emptyState.noPoliticians}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center gap-5 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">{leaderTitle[locale]}</h2>
        {(profiles ?? leaders).map((person) => (
          <Link
            key={person.id}
            className="underline underline-offset-4"
            href={leaderPath(locale, person.id)}
          >
            {person.name[locale]}
          </Link>
        ))}
      </section>
      {/* Фильтры */}
      <PoliticianFilters
        politicians={politicians}
        onFiltered={setFilteredPoliticians}
        dictionary={dictionary}
        locale={locale}
      />

      {/* Информация о результатах */}
      {filteredPoliticians.length !== politicians.length && (
        <div className="rounded-lg border border-border/50 bg-muted/50 p-3 text-sm text-muted-foreground">
          {dictionary.pages.politics.messages.foundPoliticians}:{" "}
          <span className="font-semibold text-foreground">
            {filteredPoliticians.length}
          </span>
          {filteredPoliticians.length !== politicians.length && (
            <span className="ml-2">
              ({dictionary.pages.politics.messages.outOf} {politicians.length}{" "}
              {dictionary.pages.politics.messages.total})
            </span>
          )}
        </div>
      )}

      {/* Список политиков - компактный вид */}
      {filteredPoliticians.length === 0 ? (
        <div className="rounded-lg border border-border/50 bg-muted/50 p-6 text-center text-sm text-muted-foreground">
          {dictionary.pages.politics.messages.noPoliticiansFiltered}
        </div>
      ) : (
        <div className="space-y-2">
          {/* Заголовки колонок (десктоп) */}
          <div className="hidden md:grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,0.78fr)_minmax(0,1.5fr)_minmax(0,0.66fr)_minmax(0,0.62fr)] gap-3 pl-20 pr-4 py-2 text-xs font-semibold text-muted-foreground border-b border-border/50">
            <div className="min-w-0">
              {dictionary.pages.politics.tableHeaders.name}
            </div>
            <div className="min-w-0">
              {dictionary.pages.politics.tableHeaders.birthday}
            </div>
            <div className="min-w-0">
              {dictionary.pages.politics.tableHeaders.province}
            </div>
            <div className="min-w-0">
              {dictionary.pages.politics.tableHeaders.party}
            </div>
            <div className="min-w-0">
              {dictionary.pages.politics.tableHeaders.family}
            </div>
            <div className="min-w-0">
              {dictionary.pages.politics.tableHeaders.children}
            </div>
          </div>
          {filteredPoliticians.map((politician) => (
            <PoliticianCardCompact
              key={politician.uuid}
              politician={politician}
              locale={locale}
              dictionary={dictionary}
            />
          ))}
        </div>
      )}
    </div>
  );
}
