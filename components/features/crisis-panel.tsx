"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useDictionary } from "@/hooks/use-dictionary";
import { Button } from "@/components/ui/button";
import { CourseDateInput } from "@/components/features/course-date-input";
import { calendarLabel, courseDate } from "@/lib/course-calendar";
import type { CrisisPreview } from "@/lib/server/crisis-preview";

export type EventGroup = {
  id: string;
  name: string;
  news_day: number;
  closed: boolean;
  students: { assignment: string; login: string; variant: number }[];
};
type Day = CrisisPreview["days"][number];
type Job = Day["before"][number];
function useLabels() {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "zh" ? zh : locale === "en" ? en : ru;
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const n = (v: number) => format.format(v);
  return { locale, t, n, date: (s: string) => calendarLabel(s, locale) };
}

export function Market({
  day,
  authored = false,
}: {
  day: Day;
  authored?: boolean;
}) {
  const { t, n } = useLabels();
  const remaining = new Map(day.after.map((j) => [j.id, j]));
  const groups = new Map<string, Job[]>();
  for (const j of day.before) {
    if (!groups.has(j.companyId)) groups.set(j.companyId, []);
    groups.get(j.companyId)!.push(j);
  }
  const employers = [...groups.values()].sort((a, b) =>
    a[0].company.localeCompare(b[0].company),
  );
  const range = (rows: Job[]) =>
    rows.length
      ? n(Math.min(...rows.map((j) => j.salary_min))) +
        "–" +
        n(Math.max(...rows.map((j) => j.salary_max)))
      : "—";
  const changes = employers
    .flat()
    .filter((j) => !j.project && remaining.has(j.id));
  const samePay = changes.every((j) => {
    const next = remaining.get(j.id)!;
    return j.salary_min === next.salary_min && j.salary_max === next.salary_max;
  });
  const example =
    changes.find((j) => j.salary_min % 20 || j.salary_max % 20) ?? changes[0];
  const precision = (j: Job) => {
    const result = remaining.get(j.id)!;
    return (["salary_min", "salary_max"] as const)
      .map((key) => n((j[key] * 95) / 100) + " → " + n(result[key]))
      .join("  ·  ");
  };
  const columns =
    "grid grid-cols-[minmax(0,1.5fr)_0.7fr_1fr_1fr] items-center gap-3 px-3 py-2 tabular-nums";
  return (
    <section className="space-y-2">
      <div className="flex items-baseline gap-3 flex-wrap">
        <h5 className="font-semibold">{t("Вакансии", "Vacancies", "职位")}</h5>
        <strong className="tabular-nums text-lg">
          {day.before.length} → {day.after.length}
        </strong>
        <span className="text-muted-foreground">
          {t("Проектные", "Project contracts", "项目合同")} ·{" "}
          {day.before.filter((x) => x.project).length} →{" "}
          {day.after.filter((x) => x.project).length}
        </span>
      </div>
      {authored ? null : !day.active ? (
        <p>
          {t(
            "К этой дате кризис закончится. Показан обычный рынок выбранного дня.",
            "The crisis will have ended. Both columns show this date’s normal market.",
            "危机已结束，两栏均为所选日期的正常市场。",
          )}
        </p>
      ) : !day.before.length ? (
        <p>
          {t(
            "На эту дату открытых вакансий нет.",
            "There are no open vacancies on this date.",
            "该日期没有在招职位。",
          )}
        </p>
      ) : !day.before.some((j) => !j.project) ? (
        <p>
          {t(
            "Открыты только проектные вакансии. Их условия сохраняются.",
            "Only project roles are open. Their terms stay the same.",
            "仅项目职位在招，条件不变。",
          )}
        </p>
      ) : (
        <>
          <p className="text-muted-foreground">
            {t(
              "У каждого работодателя скрывается одна заранее выбранная постоянная вакансия, если она открыта. Обе границы оплаты остальных постоянных вакансий снижаются на 5%.",
              "One preselected permanent role per employer is hidden if open. Both pay limits for the remaining permanent roles fall by 5%.",
              "每家雇主预先指定的一个在招长期职位将被隐藏。其他长期职位的薪资上下限均下调 5%。",
            )}
          </p>
          {samePay && day.before.length === day.after.length && (
            <p>
              {t(
                "Выбранные для скрытия вакансии уже закрыты. После округления ставки не меняются.",
                "The selected jobs are already closed. Rounding leaves the other rates unchanged.",
                "指定隐藏的职位已关闭，其他薪资取整后不变。",
              )}
            </p>
          )}
          {example && (
            <p>
              {t(
                "Округление до целого KAT",
                "Rounding to whole KAT",
                "取整至 KAT",
              )}{" "}
              · {example.company} · {example.title} ({range([example])})
              <span className="block tabular-nums font-medium">
                {precision(example)} KAT
              </span>
            </p>
          )}
        </>
      )}
      {!!employers.length && (
        <div className="max-h-72 overflow-auto rounded-lg border">
          <div
            className={
              columns + " sticky top-0 z-10 bg-muted font-medium text-xs"
            }
          >
            <span>{t("Работодатель", "Employer", "雇主")}</span>
            <span>{t("Вакансии", "Jobs", "职位")}</span>
            <span>{t("До, KAT", "Before, KAT", "之前，KAT")}</span>
            <span>{t("После, KAT", "After, KAT", "之后，KAT")}</span>
          </div>
          {employers.map((rows) => {
            const kept = rows.flatMap((j) => remaining.get(j.id) ?? []);
            return (
              <details
                key={rows[0].companyId}
                className="group/employer border-t"
              >
                <summary
                  className={
                    columns + " cursor-pointer hover:bg-muted/50 list-none"
                  }
                >
                  <span className="flex items-center gap-1 font-medium">
                    <ChevronRight className="size-4 shrink-0 group-open/employer:rotate-90" />
                    {rows[0].company}
                  </span>
                  <span>
                    {rows.length} → {kept.length}
                  </span>
                  <span>{range(rows)}</span>
                  <span>{range(kept)}</span>
                </summary>
                {rows.map((j) => {
                  const next = remaining.get(j.id);
                  return (
                    <div
                      key={j.id}
                      className={columns + " border-t bg-muted/20 text-xs"}
                    >
                      <span className="pl-5">{j.title}</span>
                      <span>
                        {j.project
                          ? t("Проект", "Project", "项目")
                          : t("Постоянная", "Regular", "长期")}
                      </span>
                      <span>{range([j])}</span>
                      <span>
                        {next ? range([next]) : t("Скрыта", "Hidden", "已隐藏")}
                      </span>
                      {!authored && day.active && !j.project && next && (
                        <span className="col-span-4 pl-5 text-muted-foreground">
                          {t("Округление", "Rounding", "取整")} · {precision(j)}{" "}
                          KAT
                        </span>
                      )}
                    </div>
                  );
                })}
              </details>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function GroupImpact({
  forecast,
  authored = false,
}: {
  forecast: CrisisPreview;
  authored?: boolean;
}) {
  const { t, date } = useLabels();
  const [index, select] = useState(0);
  const day = forecast.days[index] ?? forecast.days[0];
  const range = ([low, high]: number[]) =>
    low === high ? String(low) : low + "–" + high;
  const example =
    t("Пример для варианта", "Example for variant", "示例版本") +
    " № " +
    String(forecast.variant).padStart(3, "0");
  const cards = [
    [
      t("Доступно вакансий", "Available jobs", "可见职位"),
      range(day.ranges.before) + " → " + range(day.ranges.after),
    ],
    [t("Скрыто вакансий", "Hidden jobs", "隐藏职位"), range(day.ranges.hidden)],
    [
      t("Вакансий с новой оплатой", "Jobs with pay changes", "薪资变动职位"),
      range(day.ranges.payChanged),
    ],
  ];
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center flex-wrap justify-between gap-2">
        <h4 className="font-semibold text-base">
          {t("Что увидят студенты", "What students see", "学生将看到的变化")}
        </h4>
        <label className="flex items-center gap-2 flex-wrap text-muted-foreground">
          {t("День для просмотра", "Preview date", "预览日期")}
          <select
            className="h-9 max-w-full border rounded-lg px-2 bg-background text-foreground"
            value={index}
            onChange={(e) => select(+e.target.value)}
          >
            {forecast.days.map((d, i) => (
              <option key={d.day} value={i}>
                {date(d.date)}
                {!d.active
                  ? t(" · после кризиса", " · after crisis", " · 危机结束后")
                  : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {cards.map(([title, value]) => (
          <div
            key={title}
            className="bg-muted/50 rounded-xl p-3 grid content-between gap-1"
          >
            <span className="text-muted-foreground">{title}</span>
            <strong className="text-xl tabular-nums">{value}</strong>
          </div>
        ))}
      </div>
      <p className="text-muted-foreground">
        {!day.active
          ? t(
              "К этой дате кризис уже закончится. Дата запуска не меняется.",
              "The crisis will be over. Start date unchanged.",
              "危机已结束，开始日期不变。",
            )
          : Object.values(day.ranges).some(([a, b]) => a !== b)
            ? t(
                "У студентов разные варианты. Показаны минимальные и максимальные значения по группе.",
                "Ranges show differences between variants.",
                "范围表示版本之间的差异。",
              )
            : t(
                "Количество вакансий одинаково во всех вариантах группы.",
                "These counts apply to every student.",
                "每位学生都将看到这些数量。",
              )}
      </p>
      <div className="divide-y rounded-xl border px-3">
        {day.news && (
          <details className="py-3">
            <summary className="cursor-pointer font-medium">
              {t("Замена в ленте курса", "Course news change", "课程新闻变更")}{" "}
              · {day.news.after.title}
            </summary>
            <p className="my-2 text-muted-foreground">
              {example} ·{" "}
              {t(
                "Если группа видит только новости преподавателя, замена скрыта.",
                "Hidden in teacher-only feeds.",
                "仅教师新闻模式下不显示。",
              )}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["before", "after"] as const).map((k) => (
                <div
                  key={k}
                  className="rounded-lg bg-muted/40 p-3 space-y-2 break-words"
                >
                  <span className="text-muted-foreground">
                    {k === "before"
                      ? t("Без события", "Without event", "原新闻")
                      : t("Во время события", "During event", "替换后")}
                  </span>
                  <h5 className="font-semibold">{day.news![k].title}</h5>
                  <p className="whitespace-pre-line">{day.news![k].content}</p>
                </div>
              ))}
            </div>
          </details>
        )}
        <details className="py-3">
          <summary className="cursor-pointer font-medium">
            {t(
              "Вакансии и зарплаты по компаниям",
              "Jobs and pay by employer",
              "各公司职位与薪资",
            )}{" "}
            · {example}
          </summary>
          <div className="mt-3 overflow-auto">
            <Market authored={authored} day={day} />
          </div>
        </details>
      </div>
      <section className="rounded-xl border p-4 space-y-3">
        <h4 className="font-semibold text-base">
          {t(
            "Как событие повлияет на задания",
            "How the event affects assignments",
            "事件对作业的影响",
          )}
        </h4>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h5 className="font-medium">
              {t("Уже выданные работы", "Published assignments", "已发布作业")}
            </h5>
            <p className="mt-1 text-muted-foreground">
              {t(
                "Запуск кризиса сохраняет текущую версию выданной работы. Студент открывает её архив, преподаватель проверяет по тем же данным.",
                "Starting the crisis keeps each issued assignment’s current edition. The student and teacher use the same archived materials.",
                "启动危机时保留已布置作业的当前版本。学生和教师使用同一份存档资料。",
              )}
            </p>
          </div>
          <div>
            <h5 className="font-medium">
              {t("При следующей выдаче", "At the next release", "下次发布时")}
            </h5>
            <p className="mt-1 text-muted-foreground">
              {t(
                "Проверьте даты данных в задании. Если они попадают на период события, работа по рынку труда учтёт вакансии и зарплаты за эти даты.",
                "Check the assignment’s data dates. Labor-market assignments use jobs and pay for those dates, including active events.",
                "请核对数据日期。市场作业使用对应日期的职位和薪资，并计入事件影响。",
              )}
            </p>
          </div>
        </div>
        {!!forecast.affectedWorks.length && (
          <details className="py-3">
            <summary className="cursor-pointer font-medium">
              {t(
                "Задания, где данные останутся прежними",
                "Assignments keeping their data",
                "保留原数据的作业",
              )}{" "}
              · {forecast.affectedWorks.length}
            </summary>
            {forecast.affectedWorks.map((w) => (
              <p className="mt-2" key={w.id}>
                {w.title} · {date(w.date)}
              </p>
            ))}
          </details>
        )}
        <details className="border-t pt-3">
          <summary className="font-medium cursor-pointer">
            {t(
              "Кто рассчитывает ответы для нового задания?",
              "Who calculates answers for a new assignment?",
              "新作业的答案由谁计算？",
            )}
          </summary>
          <p className="mt-2">
            {t(
              "В конструкторе откройте «Проверка преподавателя» → «Добавить показатель». Выберите таблицу, поле и операцию, затем нажмите «Проверить расчёты». При выдаче система рассчитает значения для каждого варианта. По одному тексту условия формула не создаётся. Факты для проверки задаёт преподаватель, выводы и PDF он оценивает сам.",
              "Add a metric in the assignment builder. Choose a table, field and operation, then check the calculation. At release the system calculates each variant. A description alone does not define a formula. Teachers supply reference facts and grade conclusions and PDFs.",
              "在作业编辑器中添加指标，选择表、字段和运算后检查计算。发布时系统分别计算各版本。题目文字本身不会生成公式。教师提供核对事实并评阅结论和 PDF。",
            )}
          </p>
        </details>
      </section>
      {forecast.paused && (
        <p>
          {t(
            "Календарь на паузе. Отсчёт дней продолжится, когда вы снимете паузу.",
            "Calendar paused. Duration follows course dates.",
            "日历已暂停，时长按课程日期计算。",
          )}
        </p>
      )}
      {!forecast.canStart && (
        <p role="alert">
          {t(
            "Проверьте срок и правила. Событие должно менять данные группы в пределах семестра.",
            "Check duration and impact within the semester.",
            "请检查学期内的时长与效果。",
          )}
        </p>
      )}
    </div>
  );
}

export function LaunchGroup({
  forecast,
  group,
  disabled,
  onLaunch,
}: {
  forecast: CrisisPreview;
  group: EventGroup;
  disabled: boolean;
  onLaunch: () => void;
}) {
  const { date, t } = useLabels();
  const now = forecast.starts === group.news_day;
  const title = now
    ? t("Запустить для всей группы", "Launch for entire group", "为全班启动")
    : t(
        "Запланировать для всей группы",
        "Schedule for entire group",
        "为全班安排",
      );
  const period = date(forecast.firstDate) + " — " + date(forecast.lastDate);
  return (
    <div className="flex flex-wrap gap-3 items-center justify-between border-t pt-4 text-sm">
      <div className="min-w-0 break-words">
        <p className="font-medium">
          {group.name} · {t("Студентов", "Students", "学生")}{" "}
          {forecast.memberCount}
        </p>
        <p className="text-muted-foreground">{period}</p>
      </div>
      <Button
        type="button"
        className="whitespace-normal h-auto min-h-10"
        disabled={disabled || !forecast.canStart}
        onClick={() => {
          if (
            window.confirm(
              title +
                " «" +
                group.name +
                "»?\n" +
                period +
                "\n" +
                (now
                  ? t(
                      "Изменения вступят в силу сразу.",
                      "Changes apply immediately.",
                      "立即生效。",
                    )
                  : t(
                      "Изменения вступят в силу, когда группа дойдёт до даты начала.",
                      "Changes take effect on the selected course date.",
                      "到达课程开始日期时生效。",
                    )),
            )
          )
            onLaunch();
        }}
      >
        {title}
      </Button>
    </div>
  );
}

function Projection({
  group,
  disabled,
  start,
  lastStart,
}: {
  group: EventGroup & { createdOrigin: string };
  disabled: boolean;
  start: (command: object) => Promise<void>;
  lastStart: number;
}) {
  const { locale, t, date } = useLabels();
  const [starts, schedule] = useState(group.news_day);
  const [error, fail] = useState("");
  const params = {
    groupId: group.id,
    assignmentId: "group",
    startDay: String(starts),
    locale,
  };
  const valid = starts >= group.news_day && starts <= lastStart;
  const {
    data,
    isFetching,
    error: readError,
    refetch,
  } = useQuery<CrisisPreview>({
    queryKey: [
      "crisis-preview",
      params,
      group.students.map((s) => s.assignment),
    ],
    enabled: valid,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const res = await fetch(
        "/api/scenarios/preview?" + new URLSearchParams(params),
        { signal, cache: "no-store" },
      );
      const body = await res.json();
      if (!res.ok) throw Error(body.error);
      return body;
    },
  });
  return (
    <section
      aria-label={t("Прогноз кризиса", "Crisis forecast", "危机预测")}
      className="space-y-4 text-sm"
    >
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1.5 font-medium">
          {t("Дата начала", "Start date", "开始日期")}
          <CourseDateInput
            disabled={disabled}
            className="h-10 rounded-lg bg-background border px-3"
            origin={group.createdOrigin}
            day={starts}
            min={group.news_day}
            max={lastStart}
            onDay={(d) => {
              schedule(d);
              fail("");
            }}
          />
        </label>
        {valid && (
          <div className="pb-1">
            <p>
              {t("До", "Through", "至")}{" "}
              {date(courseDate(group.createdOrigin, starts + 6))}{" "}
              {t("включительно", "inclusive", "（含）")}
            </p>
            <p className="text-muted-foreground">
              {starts === group.news_day
                ? t(
                    "Начнётся сразу после подтверждения",
                    "Starts on confirmation",
                    "确认后立即开始",
                  )
                : t(
                    "Начнётся, когда группа дойдёт до этой даты",
                    "Starts on this course date",
                    "到达课程日期时开始",
                  )}
            </p>
          </div>
        )}
      </div>
      {!valid && (
        <p role="alert">
          {t("Выберите дату", "Select date", "选择日期")} ·{" "}
          {date(courseDate(group.createdOrigin, group.news_day))} —{" "}
          {date(courseDate(group.createdOrigin, lastStart))}
        </p>
      )}
      {isFetching && (
        <p role="status">
          {t(
            "Считаем изменения для всей группы…",
            "Calculating group impact…",
            "正在计算全班变化…",
          )}
        </p>
      )}
      {(error || readError) && (
        <div role="alert">
          {error || readError?.message}{" "}
          <Button
            variant="outline"
            onClick={() => {
              fail("");
              void refetch();
            }}
          >
            {t("Обновить прогноз", "Refresh preview", "刷新预览")}
          </Button>
        </div>
      )}
      {valid && data && !readError && (
        <>
          <GroupImpact key={data.previewId} forecast={data} />
          <LaunchGroup
            forecast={data}
            group={group}
            disabled={disabled || isFetching || !!error}
            onLaunch={async () => {
              try {
                await start({
                  action: "economic_crisis",
                  group: data.groupId,
                  day: data.starts,
                  assignmentId: data.assignmentId,
                  locale,
                  previewId: data.previewId,
                  inputRevision: data.inputRevision,
                  requestId: crypto.randomUUID(),
                });
              } catch (e) {
                fail(
                  e instanceof Error
                    ? e.message
                    : t("Ошибка запуска", "Launch failed", "启动失败"),
                );
              }
            }}
          />
        </>
      )}
    </section>
  );
}

export function CrisisPanel({
  group,
  lastDay,
  current,
  disabled,
  start,
}: {
  group: EventGroup & { createdOrigin: string };
  lastDay: number;
  current?: { starts: number; ends: number };
  disabled: boolean;
  start: (command: object) => Promise<void>;
}) {
  const { t, date } = useLabels();

  const left = lastDay - group.news_day + 1;
  const ready =
    !current &&
    !group.closed &&
    group.news_day <= 174 &&
    left >= 7 &&
    !!group.students.length;
  return (
    <section className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-80">
          <h4 className="font-semibold">
            {t("Экономический кризис", "Economic crisis", "经济危机")}
          </h4>
          <p className="text-sm text-muted-foreground">
            {current
              ? t(
                  "Период кризиса для всей группы",
                  "Crisis dates",
                  "危机日期",
                ) +
                " · " +
                date(courseDate(group.createdOrigin, current.starts)) +
                " — " +
                date(courseDate(group.createdOrigin, current.ends - 1))
              : group.closed || left <= 0
                ? t(
                    "В этой группе больше нет дней для запуска сценария.",
                    "This group has no days left to start a scenario.",
                    "该班级已无可启动情景的教学日。",
                  )
                : !group.students.length
                  ? t(
                      "Пригласите студентов в группу, чтобы увидеть прогноз.",
                      "A group member is required for preview.",
                      "请先添加学生。",
                    )
                  : left < 7
                    ? t(
                        `До конца курса осталось дней — ${left}. Для встроенного кризиса нужно семь. Откройте «Свои сценарии», чтобы подготовить короткую версию.`,
                        `Days remaining including today: ${left} (${group.news_day}–${lastDay}). The built-in crisis needs seven. Prepare a shorter copy below.`,
                        `含今天还剩 ${left} 个教学日（第 ${group.news_day} 至 ${lastDay} 天）。内置危机需要七天。可在下方准备短期副本。`,
                      )
                    : t(
                        "Кризис длится 7 дней курса. У каждого работодателя скроется одна заранее выбранная вакансия, если она открыта. Зарплаты в остальных постоянных вакансиях снизятся на 5%. Проектные контракты не изменятся. В готовой ленте каждый день будет одна новость о кризисе.",
                        "Seven course days. One designated regular job per company is hidden if available. Remaining regular pay drops 5%. Project jobs stay unchanged. One course news item changes daily.",
                        "持续七个教学日。每家公司隐藏一个指定的长期职位，其余长期职位薪资下调5%。项目职位不变，每天替换一条课程新闻。",
                      )}
          </p>
        </div>
      </div>
      {ready && (
        <Projection
          group={group}
          lastStart={Math.min(lastDay, 180) - 6}
          disabled={disabled}
          start={start}
        />
      )}
    </section>
  );
}
