"use client";
import { CatalogImage } from "@/components/features/catalog-image";
import { CourseDate, useCalendar } from "@/components/features/course-date";
import { useListSuffix } from "@/hooks/use-list-filters";
import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { useVacancy } from "../model/useVacancies";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import { formatCurrencyRange } from "@/components/features/labor-market/currency-utils";
import { translateEmploymentType } from "@/components/features/labor-market/employment-type-utils";

export function VacancyDetail({
  locale,
  dictionary,
  id,
}: {
  locale: Locale;
  dictionary: Dictionary;
  id: string;
}) {
  const calendar = useCalendar();
  const suffix = useListSuffix();
  const { vacancy: v, isLoading, error } = useVacancy(id, locale);
  const p = dictionary.pages.laborMarket;
  const list = `/${locale}/labor-market?tab=vacancies${suffix}`;
  if (isLoading)
    return (
      <div className="h-64 animate-pulse rounded-xl bg-muted" role="status">
        {p.loading}
      </div>
    );
  if (error || !v)
    return (
      <div role="alert">
        {p.error}{" "}
        <Link className="underline" href={list}>
          {p.labels.back}
        </Link>
      </div>
    );
  const company = `/${locale}/labor-market/companies/${v.company_id}`;
  return (
    <article className="mx-auto max-w-4xl space-y-6">
      <Link
        href={company}
        className="inline-flex items-center gap-2 hover:underline"
      >
        <ArrowLeft size={16} />
        {v.company?.name ?? p.labels.back}
      </Link>
      <header className="space-y-4 rounded-2xl border bg-card p-6">
        <CatalogImage src={v.image} small />
        <h1 className="text-3xl font-semibold">{v.title}</h1>
        <p className="text-lg">
          {formatCurrencyRange(v.salary_min, v.salary_max, locale)}
        </p>
        <p className="text-muted-foreground">
          {[
            v.location,
            v.employment_type &&
              translateEmploymentType(v.employment_type, dictionary),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {!v.policyStory && v.closes && v.closes < 180 && (
          <p>
            {
              {
                ru: "Последний день подачи",
                en: calendar ? "Apply by" : "Apply by day",
                zh: "截止日",
              }[locale]
            }{" "}
            · <CourseDate lang={locale} day={v.closes!} />
          </p>
        )}
        {v.policyStory && (
          <Link
            className="block underline underline-offset-4"
            href={`/${locale}/politics?tab=journal&story=${v.policyStory}`}
          >
            {
              { ru: "Набор по закону", en: "Hiring under law", zh: "依法招聘" }[
                locale
              ]
            }{" "}
            № {v.policyStory} ·{" "}
            {
              {
                ru: "последний день подачи",
                en: calendar ? "apply by" : "apply by day",
                zh: "截止日",
              }[locale]
            }{" "}
            <CourseDate lang={locale} day={v.closes!} />
          </Link>
        )}
        {v.law && (
          <Link
            className="block underline underline-offset-4"
            href={`/${locale}/politics?tab=journal&story=${v.law.story}`}
          >
            {
              {
                ru: "Изменение предложения по закону",
                en: "Offer adjustment under law",
                zh: "法律调整报价",
              }[locale]
            }{" "}
            № {v.law.story} · +{v.law.amount} KAT
          </Link>
        )}
        {v.discussionStory && (
          <Link
            className="block underline underline-offset-4"
            href={`/${locale}/politics?tab=journal&story=${v.discussionStory}`}
          >
            {
              {
                ru: "Обсуждение проекта · участники и заявления",
                en: "Project debate · speakers and statements",
                zh: "项目讨论与发言",
              }[locale]
            }
          </Link>
        )}
        {v.projectDay && (
          <Link
            className="block underline underline-offset-4"
            href={`/${locale}/news/$<CourseDate lang={locale} day={v.projectDay}/>`}
          >
            {
              {
                ru: "Новость об открытии набора ·",
                en: "Hiring announcement ·",
                zh: "招聘报道 · ",
              }[locale]
            }{" "}
            <CourseDate lang={locale} day={v.projectDay} />
          </Link>
        )}
      </header>
      <p className="whitespace-pre-wrap leading-relaxed">{v.description}</p>
      {!!v.requirements?.length && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">
            {p.labels.requirements}
          </h2>
          <ul className="list-disc space-y-1 pl-5">
            {v.requirements.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </section>
      )}
      <Link
        className="flex items-center gap-2 rounded-xl border p-4 hover:bg-muted"
        href={company}
      >
        <Building2 size={18} />
        {v.company?.name}
      </Link>
      <Link className="inline-block underline" href={list}>
        {p.labels.viewVacancies}
      </Link>
    </article>
  );
}
