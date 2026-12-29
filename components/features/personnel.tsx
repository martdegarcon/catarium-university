import { registryLabel } from "@/lib/registry-label";
import { CourseDate, useCalendar } from "@/components/features/course-date";
import Link from "next/link";
import type { Transfer } from "@/lib/server/personnel";
import type { Locale } from "@/app/[lang]/dictionaries";

const strings = {
  ru: {
    title: "Назначения и отставки",
    from: "Отставка",
    to: "Назначение",
    day: "День",
    source: "Сюжет",
    description:
      "Учебная ротация. Прежний министр остаётся сотрудником ведомства. Событие в новостях даёт контекст, причина отставки не установлена.",
    fixed: "Состав правительства закреплён на весь семестр.",
    pending: "На эту дату кадровых изменений нет.",
    date: "Состав на учебный день",
    current: "Текущий день",
    archive:
      "Архивный состав. Карточки людей и ведомств показывают текущий день.",
    error: "Состав недоступен",
    back: "К текущему дню",
  },
  en: {
    title: "Appointments and resignations",
    from: "Stepped down",
    to: "Appointed",
    day: "Day",
    source: "Story",
    description:
      "Simulated rotation. The former minister remains on staff. The news provides context. The reason for resignation is unknown.",
    fixed: "The cabinet is fixed for the semester.",
    pending: "No changes by this date.",
    date: "Cabinet on study day",
    current: "Current day",
    archive: "Archived cabinet. Profiles show current roles.",
    error: "Cabinet unavailable",
    back: "Return to current day",
  },
  zh: {
    title: "任免记录",
    from: "卸任",
    to: "任命",
    day: "教学日",
    source: "报道",
    description:
      "模拟轮换。原部长仍在部门任职。报道仅为背景，卸任原因尚未确定。",
    fixed: "本学期内阁固定。",
    pending: "截至当天暂无变动。",
    date: "查看内阁日期",
    current: "当前日期",
    archive: "历史内阁。个人及部门页面显示当前职位。",
    error: "内阁信息不可用",
    back: "返回当前日期",
  },
};
export function Transfers({
  history,
  locale,
}: {
  history: Transfer[];
  locale: Locale;
}) {
  if (!history.length) return null;
  const t = strings[locale];
  return (
    <section className="space-y-3 rounded-2xl border p-5 bg-card">
      <h3 className="text-xl font-semibold">{t.title}</h3>
      <p className="text-sm text-muted-foreground">{t.description}</p>
      {[...history].reverse().map((row) => (
        <article className="border-t pt-3 space-y-2" key={row.day}>
          <div className="flex flex-wrap gap-2 items-baseline">
            <b>
              <CourseDate lang={locale} prefix={t.day} day={row.day} />
            </b>
            <Link
              href={`/${locale}/politics/ministries/${row.ministryId}`}
              className="text-sm hover:underline"
            >
              {registryLabel(row.ministry, locale)}
            </Link>
            <Link
              className="ml-auto text-sm underline"
              href={`/${locale}/news/${row.day}`}
            >
              {t.source} № {row.day / 4}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[row.outgoing, row.incoming].map((p, i) => (
              <Link
                key={p.uuid}
                href={`/${locale}/politics/persons/${p.uuid}`}
                className="bg-muted/60 rounded-lg p-3 hover:bg-muted"
              >
                <span className="block text-xs text-muted-foreground">
                  {i ? t.to : t.from}
                </span>
                <span className="font-medium underline underline-offset-4">
                  {registryLabel(p.name, locale)}
                </span>
              </Link>
            ))}
          </div>
        </article>
      ))}
    </section>
  );
}
export function CabinetDate({
  locale,
  day,
  limit,
  version,
  select,
  empty,
}: {
  locale: Locale;
  day: number;
  limit: number;
  version: number;
  select: (day?: number) => void;
  empty: boolean;
}) {
  const calendar = useCalendar();
  const t = strings[locale];
  return (
    <div className="space-y-2">
      {version === 1 ? (
        <>
          <label className="flex items-center gap-3">
            {calendar
              ? { ru: "Состав на", en: "As of", zh: "任职日期" }[locale]
              : t.date}
            <select
              className="border bg-background p-2 rounded-md"
              value={day}
              onChange={(e) =>
                select(+e.target.value === limit ? undefined : +e.target.value)
              }
            >
              {Array.from({ length: limit }, (_, i) => (
                <option key={i} value={i + 1}>
                  <CourseDate day={i + 1} lang={locale} />
                  {i + 1 === limit ? " · " + t.current : ""}
                </option>
              ))}
            </select>
          </label>
          {day < limit && (
            <p className="text-sm text-muted-foreground">
              {t.archive}{" "}
              <button className="underline" onClick={() => select()}>
                {t.back}
              </button>
            </p>
          )}
          {empty && (
            <p className="text-sm text-muted-foreground">{t.pending}</p>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t.fixed}</p>
      )}
    </div>
  );
}
