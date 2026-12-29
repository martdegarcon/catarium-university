"use client";
import Link from "next/link";
import { useState } from "react";
import type { Politician } from "../model/types";
import type { Locale } from "../../../dictionaries";
import { Button } from "@/components/ui/button";

const copy = {
  ru: {
    title: "Пересечения в реестре",
    note: "Общий вуз или организация сами по себе не подтверждают личное знакомство или одновременную учёбу.",
    search: "Найти по имени",
    all: "Все",
    party: "Партия",
    ministry: "Министерство",
    university: "Вуз",
    more: "Показать ещё",
    none: "Совпадений нет",
  },
  en: {
    title: "Shared affiliations",
    note: "A shared institution alone does not establish acquaintance or overlapping study dates.",
    search: "Search by name",
    all: "All",
    party: "Party",
    ministry: "Ministry",
    university: "University",
    more: "Show more",
    none: "No matches",
  },
  zh: {
    title: "共同背景",
    note: "相同的院校或机构并不能证明两人相识或同时就读。",
    search: "按姓名搜索",
    all: "全部",
    party: "政党",
    ministry: "部门",
    university: "大学",
    more: "显示更多",
    none: "没有匹配项",
  },
};
const filters = ["all", "university", "ministry", "party"] as const;
export function ProfileLinks({
  connections = [],
  locale,
}: {
  connections: Politician["connections"];
  locale: Locale;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(4);
  const t = copy[locale];
  const matches = connections.filter(
    (p) =>
      p.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (filter === "all" || p.shared.some((a) => a.kind === filter)),
  );
  return (
    <section
      className="rounded-2xl border bg-card p-6 space-y-4"
      aria-labelledby="links-heading"
    >
      <header>
        <h2 className="text-xl font-semibold" id="links-heading">
          {t.title}{" "}
          <span
            className="text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            · {matches.length}
          </span>
        </h2>
        <p className="text-sm text-muted-foreground mt-1">{t.note}</p>
      </header>
      <div className="flex gap-2 flex-wrap">
        {filters.map((f) => (
          <Button
            key={f}
            size="sm"
            variant={f === filter ? "default" : "outline"}
            aria-pressed={f === filter}
            onClick={() => {
              setFilter(f);
              setLimit(4);
            }}
          >
            {t[f]}
          </Button>
        ))}
        <input
          type="search"
          className="border rounded-md bg-background px-3 text-sm min-h-8 flex-1"
          aria-label={t.search}
          placeholder={t.search}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(4);
          }}
        />
      </div>
      {!matches.length && <p>{t.none}</p>}
      <ul className="grid grid-cols-2 gap-3">
        {matches.slice(0, limit).map((person) => (
          <li key={person.uuid}>
            <Link
              href={`/${locale}/politics/persons/${person.uuid}`}
              className="block rounded-xl bg-muted/60 hover:bg-muted p-4 h-full"
            >
              <span className="font-medium underline underline-offset-4">
                {person.name}
              </span>
              {person.shared.map((a, i) => (
                <span
                  key={i}
                  className="mt-1 block text-sm text-muted-foreground"
                >
                  {t[a.kind]} · {a.name}
                </span>
              ))}
            </Link>
          </li>
        ))}
      </ul>
      {matches.length > limit && (
        <Button variant="outline" onClick={() => setLimit(limit + 8)}>
          {t.more} ({matches.length - limit})
        </Button>
      )}
    </section>
  );
}
