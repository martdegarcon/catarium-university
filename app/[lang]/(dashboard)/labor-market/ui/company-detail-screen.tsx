"use client";
import { useUiText } from "@/hooks/use-ui-text";

import { CatalogImage } from "@/components/features/catalog-image";
import { CourseDate } from "@/components/features/course-date";
import { useListSuffix } from "@/hooks/use-list-filters";

import { Consequences } from "@/components/features/consequences";
import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PublicationReturn } from "@/components/features/news/publication-return";
import {
  ArrowLeft,
  Building2,
  Users,
  Calendar,
  DollarSign,
  TrendingUp,
  MapPin,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompanyDetailSkeleton } from "@/components/features/labor-market/company-detail-skeleton";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import type { Company, Vacancy } from "../model/types";
import { formatCurrency } from "@/components/features/labor-market/currency-utils";
import { formatCurrencyRange } from "@/components/features/labor-market/currency-utils";
import { translateEmploymentType } from "@/components/features/labor-market/employment-type-utils";

type CompanyDetailScreenProps = {
  locale: Locale;
  dictionary: Dictionary;
  companyId: string;
};

type CompanyDetailResponse = {
  documents?: boolean;
  company: Company;
  vacancies: Vacancy[];
};

async function fetchCompanyDetail(
  companyId: string,
  locale: Locale,
): Promise<CompanyDetailResponse> {
  const res = await fetch(
    `/api/labor-market/companies/${companyId}?locale=${locale}`,
  );
  if (!res.ok) {
    throw new Error("Ошибка при загрузке компании");
  }
  return res.json();
}

export function CompanyDetailScreen({
  locale,
  dictionary,
  companyId,
}: CompanyDetailScreenProps) {
  const ui = useUiText();

  const suffix = useListSuffix();
  const router = useRouter();
  const params = useParams();
  const lang = (params?.lang as Locale) || locale;

  const { data, isLoading, error } = useQuery<CompanyDetailResponse, Error>({
    queryKey: ["company", "detail", companyId, locale],
    queryFn: () => fetchCompanyDetail(companyId, locale),
    staleTime: 0,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return <CompanyDetailSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="w-full space-y-4">
        <Button
          variant="outline"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          {dictionary.pages.laborMarket.labels?.back ||
            ui("Назад", "Back", "返回")}
        </Button>
        <div className="rounded-lg border border-destructive p-6 text-center text-sm text-destructive">
          {dictionary.pages.laborMarket.error ||
            ui(
              "Ошибка при загрузке компании",
              "Could not load company",
              "无法加载公司",
            )}
        </div>
      </div>
    );
  }

  const { company, vacancies } = data;
  const effect = company.implementation;
  const tr = (ru: string, en: string, zh: string) =>
    locale === "en" ? en : locale === "zh" ? zh : ru;

  return (
    <div className="w-full space-y-8">
      {/* Кнопка "Назад" */}
      <PublicationReturn locale={locale}>
        <Link href={`/${lang}/labor-market?tab=companies${suffix}`}>
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {dictionary.pages.laborMarket.labels?.back ||
              ui("Назад к компаниям", "Back to companies", "返回公司列表")}
          </Button>
        </Link>
      </PublicationReturn>
      {data.documents && (
        <Button asChild variant="outline" className="mb-4 ml-3">
          <Link href={`/${lang}/labor-market/aventa`}>
            {tr("Документы компании", "Company documents", "公司文件")}
          </Link>
        </Button>
      )}

      {/* Заголовок компании */}
      <div className="flex items-start gap-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-border/50 bg-muted/40 backdrop-blur-sm">
          <Building2 className="h-8 w-8 text-muted-foreground" />
        </div>
        <div className="flex-1">
          <CatalogImage src={company.logo_url} small />
          <h1 className="text-4xl font-bold mb-2">{company.name}</h1>
          {company.description && (
            <p className="text-lg text-muted-foreground">
              {company.description}
            </p>
          )}
        </div>
      </div>

      {/* Информация о компании */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {company.employee_count && (
          <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                {dictionary.pages.laborMarket.labels.employeeCount}
              </span>
            </div>
            <p className="text-xl font-semibold text-foreground">
              {new Intl.NumberFormat("ru-RU").format(company.employee_count)}
            </p>
          </div>
        )}

        {company.founded_year && (
          <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                {dictionary.pages.laborMarket.labels.foundedYear}
              </span>
            </div>
            <p className="text-xl font-semibold text-foreground">
              {company.founded_year}
            </p>
          </div>
        )}

        {company.average_salary && (
          <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                {dictionary.pages.laborMarket.labels.averageSalary}
              </span>
            </div>
            <p className="text-xl font-semibold text-foreground">
              {formatCurrency(company.average_salary, locale)}
            </p>
          </div>
        )}

        {company.authorized_capital && (
          <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                {dictionary.pages.laborMarket.labels.authorizedCapital}
              </span>
            </div>
            <p className="text-xl font-semibold text-foreground">
              {formatCurrency(company.authorized_capital, locale)}
            </p>
          </div>
        )}

        {company.net_profit != null && (
          <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                {dictionary.pages.laborMarket.labels.netProfit}
              </span>
            </div>
            <p className="text-xl font-semibold text-foreground">
              {formatCurrency(company.net_profit, locale)}
            </p>
          </div>
        )}

        {company.balance && (
          <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                {dictionary.pages.laborMarket.labels.balance}
              </span>
            </div>
            <p className="text-xl font-semibold text-foreground">
              {formatCurrency(company.balance, locale)}
            </p>
          </div>
        )}
      </div>

      {effect && (
        <section className="space-y-4 rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <Link
              className="text-lg font-semibold underline underline-offset-4"
              href={`/${locale}/politics?tab=journal&story=${effect.story}`}
            >
              {tr("Исполнение закона", "Implementation of law", "法律实施")} №{" "}
              {effect.story}
            </Link>
            <span className="rounded-lg bg-muted px-3 py-2 text-sm">
              {effect.label}
            </span>
          </div>
          <p>
            {effect.listing ? (
              <Link
                className="underline"
                href={`/${locale}/labor-market/vacancies/${effect.listing}`}
              >
                {effect.title}
              </Link>
            ) : (
              effect.title
            )}{" "}
            · {tr("приём заявок", "applications", "申请期")}{" "}
            <CourseDate day={effect.opens} lang={locale} />–
            <CourseDate day={effect.close - 1} lang={locale} />
          </p>
          <dl className="grid grid-cols-3 gap-3">
            {[
              [tr("Запуск", "Setup", "启动费用"), effect.setup],
              [
                tr("Выплачено по договору", "Contract payments", "合同付款"),
                effect.payroll,
              ],
              [tr("Всего расходов", "Total expenses", "总费用"), effect.cost],
            ].map(([title, value]) => (
              <div className="rounded-lg bg-muted/40 p-3" key={title}>
                <dt className="text-sm text-muted-foreground">{title}</dt>
                <dd className="mt-1 text-lg font-semibold">
                  {formatCurrency(Number(value), locale)}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">
            {tr(
              "Расходы уже учтены в прибыли и балансе. Штат учитывает только действующие договоры.",
              "Expenses are included in profit and balance. Headcount includes active contracts only.",
              "费用已计入利润与余额。仅在职合同计入员工人数。",
            )}
          </p>
        </section>
      )}
      <Consequences scope="company" id={companyId} locale={locale} />
      {/* Вакансии компании */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">
          {dictionary.pages.laborMarket.labels?.viewVacancies ||
            ui("Вакансии компании", "Open positions", "公司职位")}
        </h2>

        {vacancies.length === 0 ? (
          <div className="rounded-lg border border-border/50 bg-muted/50 backdrop-blur-xl p-6 text-center text-sm text-muted-foreground">
            {dictionary.pages.laborMarket.labels?.noVacancies ||
              ui(
                "У компании пока нет вакансий",
                "This company has no openings yet",
                "该公司暂无空缺职位",
              )}
          </div>
        ) : (
          <div className="grid gap-4">
            {vacancies.map((vacancy) => (
              <Link
                key={vacancy.id}
                href={`/${lang}/labor-market/vacancies/${vacancy.id}`}
                className="group relative overflow-hidden rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6 shadow-lg shadow-black/5"
              >
                <div className="relative space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold mb-1.5">
                      {vacancy.title}
                    </h3>
                    {vacancy.description && (
                      <p className="text-sm text-muted-foreground/90 line-clamp-2 leading-relaxed">
                        {vacancy.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {vacancy.location && (
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-border/50 bg-muted/40 backdrop-blur-sm px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
                        <MapPin className="h-3 w-3 text-muted-foreground" />
                        <span>{vacancy.location}</span>
                      </div>
                    )}

                    {vacancy.employment_type && (
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-border/50 bg-muted/40 backdrop-blur-sm px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
                        <Briefcase className="h-3 w-3 text-muted-foreground" />
                        <span>
                          {translateEmploymentType(
                            vacancy.employment_type,
                            dictionary,
                          )}
                        </span>
                      </div>
                    )}

                    {vacancy.salary_min && vacancy.salary_max && (
                      <div className="rounded-xl border border-white/30 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 backdrop-blur-md px-4 py-2 text-xs font-medium text-foreground shadow-sm">
                        {formatCurrencyRange(
                          vacancy.salary_min,
                          vacancy.salary_max,
                          locale,
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
