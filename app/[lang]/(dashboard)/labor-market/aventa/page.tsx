import Link from "next/link";
import type { Locale } from "@/app/[lang]/dictionaries";
import { aventaId, papers } from "@/lib/server/aventa";
import { sourceContext } from "../source-context";

export default async function Documents({
  params,
}: {
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const { active, start, date, t } = await sourceContext(lang);
  const docs = await papers(
    lang,
    start,
    active.news_day,
    active.variant_no,
    active.group_id,
  );
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <Link
        className="text-sm text-muted-foreground hover:underline"
        href={`/${lang}/labor-market/companies/${aventaId}`}
      >
        ← {t("Карточка компании", "Company profile", "公司简介")}
      </Link>
      <header>
        <p className="text-sm font-medium text-muted-foreground">
          {t(
            "АВЕНТА · Учебная отчётность",
            "Aventa · Simulation records",
            "Aventa · 模拟报表",
          )}{" "}
          · KAT
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {t("Документы компании", "Company documents", "公司文件")}
        </h1>
      </header>
      {Array.from(new Set(docs.map((p) => p.day)))
        .reverse()
        .map((day) => (
          <section key={day} className="space-y-3">
            <h2 className="font-semibold text-lg">{date(day)}</h2>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {docs
                .filter((p) => p.day === day)
                .map((doc) => (
                  <article
                    className="rounded-xl border bg-card p-5 space-y-4 break-inside-avoid scroll-mt-20"
                    key={doc.number}
                    id={doc.number}
                  >
                    <h3 className="font-semibold">
                      <a
                        href={"#" + doc.number}
                        className="text-muted-foreground mr-3 hover:underline"
                      >
                        {doc.number}
                      </a>
                      {doc.title}
                    </h3>
                    <dl className="text-sm divide-y">
                      {doc.entries.map(([name, value], i) => (
                        <div
                          key={i}
                          className="flex justify-between gap-4 py-2"
                        >
                          <dt>{name}</dt>
                          <dd className="tabular-nums whitespace-pre-wrap break-words min-w-0 text-right font-medium">
                            {value.toLocaleString(lang)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    {doc.note && (
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {doc.note}
                      </p>
                    )}
                  </article>
                ))}
            </div>
          </section>
        ))}
    </section>
  );
}
