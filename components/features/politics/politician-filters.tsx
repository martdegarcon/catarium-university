"use client";
import { genderLabel } from "@/lib/registry-label";
import { useUiText } from "@/hooks/use-ui-text";

import {
  useTextFilter,
  useMultipleFilter,
  useAgeFilter,
} from "@/hooks/use-list-filters";

import { useMemo, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X, Users, Calendar } from "lucide-react";
import type { Politician } from "@/app/[lang]/(dashboard)/politics/model/types";
import type { Dictionary } from "@/types/dictionary";
import type { Locale } from "@/app/[lang]/dictionaries";

type PoliticianFiltersProps = {
  politicians: Politician[];
  onFiltered: (filtered: Politician[]) => void;
  dictionary: Dictionary;
  locale: Locale;
};

export function PoliticianFilters({
  politicians,
  onFiltered,
  dictionary,
  locale,
}: PoliticianFiltersProps) {
  const ui = useUiText();

  const [searchQuery, setSearchQuery] = useTextFilter("q");
  const [selectedParties, setSelectedParties] = useMultipleFilter("party");
  const [selectedGenders, setSelectedGenders] = useMultipleFilter("gender");
  const [ageRange, setAgeRange] = useAgeFilter();

  // Объединяем только подписи фильтра. Членства и ссылки сохраняют исходные UUID.
  const parties = useMemo(
    () =>
      Array.from(
        new Set(
          politicians.flatMap(
            (p) =>
              p.parties?.flatMap((m) =>
                m.political_party ? [m.political_party.name.trim()] : [],
              ) ?? [],
          ),
        ),
      ).sort(),
    [politicians],
  );
  const genders = useMemo(
    () =>
      Array.from(
        new Set(
          politicians.flatMap((p) => (p.gender ? [p.gender.name.trim()] : [])),
        ),
      ).sort(),
    [politicians],
  );
  const invalidAge =
    [ageRange.min, ageRange.max].some(
      (n) => n !== null && (!Number.isInteger(n) || n < 0 || n > 120),
    ) ||
    (ageRange.min !== null &&
      ageRange.max !== null &&
      ageRange.min > ageRange.max);
  // Вычисляем возраст из даты рождения
  const calculateAge = (birthday: string | null | undefined): number | null => {
    if (!birthday) return null;
    const birthDate = new Date(birthday);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }
    return age;
  };

  // Фильтрация
  const filteredPoliticians = useMemo(() => {
    let filtered = politicians;

    // Поиск по имени
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      filtered = filtered.filter((politician) =>
        politician.name.toLowerCase().includes(query),
      );
    }

    // Фильтр по партиям
    if (selectedParties.size > 0) {
      filtered = filtered.filter((politician) => {
        if (!politician.parties || politician.parties.length === 0)
          return false;
        return politician.parties.some(
          (member) =>
            member.political_party &&
            selectedParties.has(member.political_party.name.trim()),
        );
      });
    }

    // Фильтр по полу
    if (selectedGenders.size > 0) {
      filtered = filtered.filter(
        (politician) =>
          politician.gender &&
          selectedGenders.has(politician.gender.name.trim()),
      );
    }

    // Фильтр по возрасту
    if (ageRange.min !== null || ageRange.max !== null) {
      filtered = filtered.filter((politician) => {
        const age = politician.age ?? calculateAge(politician.birthday);
        if (age === null) return false;

        const minMatch = ageRange.min === null || age >= ageRange.min;
        const maxMatch = ageRange.max === null || age <= ageRange.max;

        return minMatch && maxMatch;
      });
    }

    return filtered;
  }, [politicians, searchQuery, selectedParties, selectedGenders, ageRange]);

  // Передаем отфильтрованных политиков родителю
  useEffect(() => {
    onFiltered(filteredPoliticians);
  }, [filteredPoliticians, onFiltered]);

  const toggleParty = (partyName: string) => {
    const newSet = new Set(selectedParties);
    if (newSet.has(partyName)) {
      newSet.delete(partyName);
    } else {
      newSet.add(partyName);
    }
    setSelectedParties(newSet);
  };

  const toggleGender = (genderName: string) => {
    const newSet = new Set(selectedGenders);
    if (newSet.has(genderName)) {
      newSet.delete(genderName);
    } else {
      newSet.add(genderName);
    }
    setSelectedGenders(newSet);
  };

  const handleAgeMinChange = (value: string) => {
    const num = value === "" ? null : Number(value);
    setAgeRange((prev) => ({ ...prev, min: num }));
  };

  const handleAgeMaxChange = (value: string) => {
    const num = value === "" ? null : Number(value);
    setAgeRange((prev) => ({ ...prev, max: num }));
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedParties(new Set());
    setSelectedGenders(new Set());
    setAgeRange({ min: null, max: null });
  };

  const hasActiveFilters =
    searchQuery ||
    selectedParties.size > 0 ||
    selectedGenders.size > 0 ||
    ageRange.min !== null ||
    ageRange.max !== null;

  return (
    <div className="space-y-4 rounded-lg border border-border/50 bg-muted/50 backdrop-blur-xl p-4">
      {/* Поиск */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
        <Input
          placeholder={ui(
            "Поиск по имени...",
            "Search by name…",
            "按姓名搜索…",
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

      {/* Фильтры по партиям */}
      {parties.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Users className="h-4 w-4" />
            {dictionary.pages.politics.labels.politicalParty}:
          </div>
          <div className="flex flex-wrap gap-2">
            {parties.map((partyName) => (
              <Button
                key={partyName}
                variant={selectedParties.has(partyName) ? "default" : "outline"}
                size="sm"
                onClick={() => toggleParty(partyName)}
              >
                {partyName}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Фильтры по полу */}
      {genders.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            {dictionary.pages.politics.labels.gender}:
          </div>
          <div className="flex flex-wrap gap-2">
            {genders.map((genderName) => (
              <Button
                key={genderLabel(genderName, locale)}
                variant={
                  selectedGenders.has(genderName) ? "default" : "outline"
                }
                size="sm"
                onClick={() => toggleGender(genderName)}
              >
                {genderLabel(genderName, locale)}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Фильтр по возрасту */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Calendar className="h-4 w-4" />
          {ui("Возраст:", "Age", "年龄")}
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            aria-invalid={invalidAge}
            placeholder={ui("От", "From", "最低")}
            value={ageRange.min === null ? "" : ageRange.min}
            onChange={(e) => handleAgeMinChange(e.target.value)}
            className="w-24 border-border/50 bg-muted/40 backdrop-blur-xl"
            min="0"
            max="120"
          />
          <span className="text-sm text-muted-foreground">-</span>
          <Input
            type="number"
            aria-invalid={invalidAge}
            placeholder={ui("До", "To", "最高")}
            value={ageRange.max === null ? "" : ageRange.max}
            onChange={(e) => handleAgeMaxChange(e.target.value)}
            className="w-24 border-border/50 bg-muted/40 backdrop-blur-xl"
            min="0"
            max="120"
          />
          <span className="text-sm text-muted-foreground">
            {ui("лет", "years", "岁")}
          </span>
        </div>
      </div>

      {invalidAge && (
        <p role="alert" className="text-sm text-destructive">
          {dictionary.pages.politics.labels.ageError}
        </p>
      )}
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
