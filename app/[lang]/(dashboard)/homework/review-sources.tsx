import { registryLabel } from "@/lib/registry-label";
import type { countryArchive } from "@/lib/server/homework-card";
import type { LaborDay } from "@/lib/server/labor-task";
import type { MediaEvidence } from "@/lib/server/media-task";
import { calendarLabel } from "@/lib/course-calendar";
import { useDictionary } from "@/hooks/use-dictionary";
import { useEffect, type ReactNode } from "react";

export type Archive = Awaited<ReturnType<typeof countryArchive>>;
type Proof = {
  date?: string;
  month?: string;
  statements?: { date: string; count: number; id: string }[];
};
export type ReviewData = {
  metrics?: {
    date?: string;
    scope?: string;
    unit: string;
    label: string;
    numerator: number | string | null;
    denominator: number | string | null;
  }[];
  proof?: Proof;
  market?: LaborDay[];
  evidence?: MediaEvidence[];
  labels?: string[];
  display?: string[];
  facts?: string[];
  expected: (number | string)[];
};
function goToRecord(id: string) {
  const node = document.getElementById(id);
  if (!node) return;
  for (let el: HTMLElement | null = node; el; el = el.parentElement)
    if (el instanceof HTMLDetailsElement) el.open = true;
  node.scrollIntoView({ block: "center" });
}
export function ReviewSources({
  result: r,
  card,
}: {
  result: ReviewData;
  card: {
    work: string;
    assignment: string;
    version?: string;
    country?: Archive;
  };
}) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "en" ? en : locale === "zh" ? zh : ru;
  const prefix = "source-" + card.version + "-";
  useEffect(() => {
    function open() {
      const id = location.hash.slice(1);
      if (id.startsWith(prefix)) goToRecord(id);
    }
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [prefix]);
  const link = (key: string, title: string) => (
    <a
      key={key}
      className="block text-primary underline underline-offset-2"
      href={`/${locale}/homework?work=${card.work}&assignment=${card.assignment}#${prefix}${key}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
          return;
        event.preventDefault();
        window.history.replaceState(
          window.history.state,
          "",
          event.currentTarget.href,
        );
        goToRecord(prefix + key);
      }}
    >
      {title}
    </a>
  );
  const date = (value: string) => calendarLabel(value, locale);
  const mediaLabels = [
    t("Обследование", "Inspection", "检查"),
    t("Первая версия о наборе", "First recruitment claim", "首次招聘推测"),
    t("Позиция компании", "Company statement", "企业声明"),
    t("Мнение эксперта", "Expert opinion", "专家意见"),
    t("Участники заседания", "Participants", "与会者"),
    t("Решение", "Decision", "决定"),
  ];
  const row = (
    key: string,
    label: string,
    source: ReactNode,
    value: ReactNode,
    note?: string,
  ) => (
    <tr key={key} className="border-t align-top [&>*]:p-3">
      <th scope="row" className="font-medium">
        {label}
      </th>
      <td>{source}</td>
      <td>
        {value}
        {note && <p className="mt-1 text-muted-foreground">{note}</p>}
      </td>
    </tr>
  );
  const archive = card.country,
    proof = r.proof;
  return (
    <>
      <table
        data-review-table=""
        className="mt-4 text-sm w-full text-left table-fixed"
      >
        <thead className="bg-muted [&_th]:p-3">
          <tr>
            <th>{t("Показатель", "Indicator", "指标")}</th>
            <th>{t("Источник и дата", "Source and date", "来源与日期")}</th>
            <th>{t("Ожидаемый результат", "Expected result", "预期结果")}</th>
          </tr>
        </thead>
        <tbody>
          {r.evidence?.map((e, i) =>
            row(
              e.sources[0].id,
              mediaLabels[i],
              e.sources.map((s) =>
                link(
                  s.revision,
                  registryLabel(s.author.name, locale) + " · " + date(s.date),
                ),
              ),
              e.status,
              e.limit,
            ),
          )}
          {r.metrics?.map((m, i) => {
            const day = r.market?.find((d) => d.date === m.date);
            const prod = m.scope === proof?.month && !!proof?.month;
            const source = day
              ? link(
                  day.date + "-" + day.revision,
                  t("Вакансии", "Vacancies", "招聘") + " · " + date(day.date),
                )
              : prod
                ? link(
                    "production",
                    t("Производство", "Production", "生产") +
                      " · " +
                      proof?.month,
                  )
                : link(
                    "people",
                    t(
                      "Минэнерго и вузы",
                      "Ministry and universities",
                      "能源部与高校",
                    ) +
                      " · " +
                      date(proof!.date!),
                  );
            const value = r.display?.[i] ?? r.expected[i];
            const caption = r.labels?.[i] ?? m.label;
            const label =
              m.unit === "%"
                ? caption.replace(" · " + m.numerator + "/" + m.denominator, "")
                : caption;
            return row(
              String(i),
              label,
              source,
              value,
              m.unit === "%" && m.numerator !== null && m.denominator !== null
                ? m.numerator.toLocaleString(locale) +
                    " / " +
                    m.denominator.toLocaleString(locale)
                : undefined,
            );
          })}
          {proof?.statements?.map((s) =>
            row(
              s.id,
              t("Численность штата", "Headcount", "在册人数"),
              link(s.id, s.id + " · " + date(s.date)),
              s.count.toLocaleString(locale),
            ),
          )}
        </tbody>
      </table>
      {archive && (
        <>
          <details
            className="mt-3 rounded-lg border p-3 text-sm"
            id={prefix + "people"}
          >
            <summary className="cursor-pointer">
              {t(
                "Политики и образование",
                "Politicians and education",
                "政治人物与教育",
              )}{" "}
              · {date(proof!.date!)}
            </summary>
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th>{t("Политик", "Politician", "政治人物")}</th>
                    <th>{t("Минэнерго", "Energy ministry", "能源部")}</th>
                    <th>
                      {t(
                        "Отечественные вузы",
                        "Domestic universities",
                        "国内高校",
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {archive.people.map((p) => (
                    <tr key={p.id} className="border-t [&>td]:p-2">
                      <td>{registryLabel(p.name, locale)}</td>
                      <td>
                        {p.staff ? t("Да", "Yes", "是") : t("Нет", "No", "否")}
                      </td>
                      <td>
                        {p.universities
                          .map((u) => registryLabel(u.name, locale))
                          .join(", ") || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <details
            className="mt-3 rounded-lg border p-3 text-sm"
            id={prefix + "production"}
          >
            <summary className="cursor-pointer">
              {t("Производство", "Production", "生产")} · {proof?.month}
            </summary>
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th>{t("Компания", "Company", "公司")}</th>
                    <th>KAT</th>
                    <th>
                      {t(
                        "Контрагент и роль",
                        "Partner and role",
                        "合作方与职责",
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {archive.production.map((p) => (
                    <tr key={p.id} className="border-t [&>td]:p-2">
                      <td>{p.company}</td>
                      <td>{p.funding.toLocaleString(locale)}</td>
                      <td>{p.partners.join(", ") || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
      {proof?.statements?.map((s) => (
        <details
          className="mt-3 rounded-lg border p-3 text-sm"
          key={s.id}
          id={prefix + s.id}
        >
          <summary className="cursor-pointer">
            {s.id} · {date(s.date)}
          </summary>
          {t("Численность штата", "Headcount", "在册人数")} ·{" "}
          {s.count.toLocaleString(locale)}
        </details>
      ))}
    </>
  );
}
