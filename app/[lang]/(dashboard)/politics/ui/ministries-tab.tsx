"use client";
import Link from "next/link";
import { Building2, ArrowUpRight } from "lucide-react";
import { useMinistries } from "../model/useMinistries";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";

export function MinistriesTab({
  locale,
  dictionary,
}: {
  locale: Locale;
  dictionary: Dictionary;
}) {
  const { ministries, isLoading, error } = useMinistries();
  const p = dictionary.pages.politics;
  if (isLoading) return <p role="status">{p.loading}</p>;
  if (error) return <p role="alert">{p.error}</p>;
  if (!ministries.length) return <p>{p.emptyState.noMinistries}</p>;
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">
        {p.labels.ministries} · {ministries.length}
      </h2>
      <div className="grid gap-4 xl:grid-cols-2">
        {ministries.map((m) => (
          <Link
            key={m.uuid}
            href={`/${locale}/politics/ministries/${m.uuid}`}
            className="flex items-start gap-3 rounded-xl border bg-card p-5 transition-colors hover:bg-muted focus-visible:ring-2"
          >
            <Building2 className="mt-1 size-5 shrink-0 text-muted-foreground" />
            <div className="flex-1">
              <h3 className="font-semibold">{m.name}</h3>
              {m.description && (
                <p className="mt-2 text-sm text-muted-foreground">
                  {m.description}
                </p>
              )}
            </div>
            <ArrowUpRight className="size-4 shrink-0" />
          </Link>
        ))}
      </div>
    </section>
  );
}
