import { ArchiveTable } from "./archive-table";
import { activeListings } from "@/lib/server/labor-task";
import { rows } from "@/lib/server/api";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, type Locale } from "@/app/[lang]/dictionaries";
import { marketSnapshot } from "@/lib/server/labor";
import { courseDate } from "@/lib/course-calendar";
import { translateEmploymentType } from "@/components/features/labor-market/employment-type-utils";
import { sourceContext } from "../source-context";
import type { Vacancy } from "../model/types";

export default async function Archive({
  params,
  searchParams,
}: {
  params: Promise<{ lang: Locale }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { lang } = await params;
  const { active, start, date, t } = await sourceContext(lang);
  const days = Array.from(
    { length: Math.min(active.news_day, 4) },
    (_, i) => i + 1,
  );
  const request = (await searchParams).date ?? start;
  const day = days.find((d) => courseDate(start, d) === request);
  if (!day) notFound();
  const [edition] = await rows(
    "select labor_id from campus.editions where id=$1 and language=$2",
    [day, lang],
  );
  if (!edition?.labor_id) notFound();
  const market = await marketSnapshot(
    day,
    active.variant_no,
    active.group_id,
    lang,
    true,
    active.course_version,
  );
  const jobs = activeListings(
    (await market.vacancies()) as (Vacancy & {
      opens: number;
      closes: number;
    })[],
    day,
  );
  const dictionary = await getDictionary(lang);
  return (
    <section className="space-y-5">
      <Link
        className="text-sm text-muted-foreground hover:underline"
        href={`/${lang}/labor-market?tab=vacancies`}
      >
        ← {t("Рынок труда", "Labour market", "劳动力市场")}
      </Link>
      <h1 className="text-3xl font-semibold">
        {t("Архив вакансий", "Vacancy archive", "招聘档案")}
      </h1>
      <nav className="flex flex-wrap gap-2">
        {days.map((d) => (
          <Link
            key={d}
            aria-current={day === d ? "date" : undefined}
            className={
              "rounded-lg px-4 py-2 text-sm border " +
              (day === d
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted")
            }
            href={`/${lang}/labor-market/archive?date=${courseDate(start, d)}`}
          >
            {date(d)}
          </Link>
        ))}
      </nav>
      <ArchiveTable
        key={request}
        label={t(
          "Поиск по названию вакансии",
          "Search job titles",
          "按岗位名称搜索",
        )}
        titles={jobs.map((j) => j.title)}
        head={
          <thead className="bg-muted">
            <tr>
              {[
                "№",
                t("Работодатель", "Employer", "雇主"),
                t("Вакансия", "Position", "岗位"),
                t("Занятость", "Employment", "用工形式"),
                t("Приём заявок", "Application window", "申请时间"),
                "KAT",
              ].map((label) => (
                <th className="p-3" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
        }
      >
        {jobs.map((job) => (
          <tr
            key={job.id}
            id={job.id}
            className="border-t align-top hover:bg-muted/40 [&>td]:p-3"
          >
            <td>
              <a
                className="font-mono text-xs text-muted-foreground hover:underline"
                href={"#" + job.id}
              >
                {job.id.slice(0, 8)}
              </a>
            </td>
            <td>
              <Link
                className="hover:underline"
                href={`/${lang}/labor-market/companies/${job.company_id}`}
              >
                {job.company?.name}
              </Link>
            </td>
            <td>
              <details>
                <summary className="cursor-pointer">{job.title}</summary>
                <p className="pt-2 text-muted-foreground">{job.description}</p>
              </details>
            </td>
            <td>{translateEmploymentType(job.employment_type!, dictionary)}</td>
            <td className="tabular-nums text-xs">
              {courseDate(start, job.opens)} — {courseDate(start, job.closes)}
            </td>
            <td className="tabular-nums whitespace-nowrap">
              {job.salary_min?.toLocaleString(lang)} –{" "}
              {job.salary_max?.toLocaleString(lang)}
            </td>
          </tr>
        ))}
      </ArchiveTable>
    </section>
  );
}
