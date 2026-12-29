"use client";
import { courseLabel } from "@/lib/course-labels";
import { useUiText } from "@/hooks/use-ui-text";

import { CourseDateInput } from "@/components/features/course-date-input";
import { courseDay, courseDate, calendarLabel } from "@/lib/course-calendar";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUp, ArrowDown, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { languageLabel } from "@/lib/homework-catalog";
import { useDictionary } from "@/hooks/use-dictionary";
import { dateMSK } from "@/lib/gradebook";
import {
  checkPlan,
  expired,
  type Entry,
  type Course,
  type Group,
  type Template,
} from "@/lib/curriculum";
type Data = {
  groups: Group[];
  group: Group;
  bank: Template[];
  taken: string[];
  plan: Course;
  events: { message: string; day: number; happened: string }[];
};

const input =
  "mt-1 block h-10 w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-sm";
const api = "/api/curriculum";
async function request(group = "", body?: unknown): Promise<Data> {
  const res = await fetch(
    api +
      "?locale=" +
      location.pathname.split("/")[1] +
      (group ? "&group=" + group : ""),
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
export default function Plan() {
  const ui = useUiText();
  const phases = {
    draft: ui("Черновик", "Draft", "草稿"),
    paused: ui("На паузе", "Paused", "已暂停"),
    active: ui("Активен", "Active", "执行中"),
  };

  const { locale } = useDictionary();
  const [data, set] = useState<Data>(),
    [rows, change] = useState<Entry[]>([]),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [preview, show] = useState(false);
  useEffect(() => {
    let live = true;
    request(new URLSearchParams(window.location.search).get("group") ?? "")
      .then((d) => {
        if (live) {
          set(d);
          change(d.plan?.steps ?? []);
        }
      })
      .catch((e) => {
        if (live) fail(courseLabel(e.message, locale));
      });
    return () => {
      live = false;
    };
  }, [locale]);
  const back = (
    <Link
      href={"/" + locale + "/homework"}
      className="inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 text-sm hover:bg-muted"
    >
      <ArrowLeft size={16} />
      {ui("Журнал заданий", "Assignments", "作业记录")}
    </Link>
  );
  if (!data?.group)
    return (
      <div className="space-y-4">
        {back}
        <p>
          {error ||
            (data
              ? ui(
                  "Создайте учебную группу в разделе «Учёба».",
                  "Create a group under Study groups.",
                  "请先在“教学小组”中创建小组。",
                )
              : ui(
                  "Загрузка программы…",
                  "Loading plan…",
                  "正在加载教学计划…",
                ))}
        </p>
      </div>
    );
  const { group, groups, bank, plan, taken, events } = data;
  const origin = group.origin ?? group.start;
  const last = Math.min(180, courseDay(origin, group.end));
  const date = (n: number) => courseDate(origin, n);
  const label = (n: number) => calendarLabel(date(n), locale);
  function dueDate(n: number) {
    const preferred = date(n + 7);
    return preferred > group.end
      ? group.end
      : preferred < group.today
        ? group.today
        : preferred;
  }
  function schedule(i: number, n: number, task?: Template) {
    const r = rows[i];
    const next: Partial<Entry> = { day: n };
    if (task) next.template = task.id;
    if (n >= 1 && n <= last) {
      const suggested = task?.suggestedDue;
      if (
        suggested &&
        suggested >= date(n) &&
        suggested >= group.today &&
        suggested <= group.end
      )
        next.due = suggested;
      else if (!r.due || r.due === dueDate(r.day) || r.due < date(n))
        next.due = dueDate(n);
    }
    update(i, next);
  }
  const dirty = JSON.stringify(rows) !== JSON.stringify(plan.steps);
  const issues = checkPlan(group, bank, rows, taken, locale);
  const needsDate = issues.some((i) => i.includes(expired));
  const valid =
    rows.length > 0 && !issues.some((i) => i.some((e) => e !== expired));
  const editing = plan.phase !== "active" && !preview;
  const title = (r: Entry) =>
    bank.find((b) => b.id === r.template)?.title ??
    ui("Недоступное задание", "Unavailable assignment", "该作业不可用");
  const update = (i: number, patch: Partial<Entry>) =>
    change(rows.map((r, n) => (i === n ? { ...r, ...patch } : r)));
  function move(i: number, to: number) {
    const next = rows.slice();
    next.splice(to, 0, ...next.splice(i, 1));
    change(next);
  }
  function add(ids: string[]) {
    change([
      ...rows,
      ...ids.map((template, i) => {
        const day = Math.min(
          last,
          Math.max(group.day, rows.at(-1)?.day ?? 0) + i * 10,
        );
        return {
          key: crypto.randomUUID(),
          template,
          day,
          optional: false,
          due: dueDate(day),
          note: "",
          after: null,
          min: null,
        };
      }),
    ]);
  }
  async function run(action: string, key?: string) {
    if (
      action === "load" &&
      dirty &&
      !confirm(
        ui(
          "Отменить несохранённые изменения?",
          "Discard unsaved changes?",
          "放弃尚未保存的更改吗？",
        ),
      )
    )
      return;
    if (
      action === "skip" &&
      !confirm(
        ui(
          "Пропустить этот шаг без выдачи? Вернуть его можно будет новым шагом.",
          "Skip this step without assigning the work? You can add it again as a new step.",
          "跳过此步骤且不布置作业吗？稍后可作为新步骤重新添加。",
        ),
      )
    )
      return;
    if (
      action === "release" &&
      !confirm(
        ui(
          "Опубликовать задание сейчас, вне расписания? Условие по оценке сохранится.",
          "Release this assignment early? The grade requirement will still apply.",
          "立即提前布置此作业吗？成绩要求仍然有效。",
        ),
      )
    )
      return;
    wait(true);
    fail("");
    try {
      const d = await request(
        action === "load" ? key : "",
        action === "load"
          ? undefined
          : {
              action,
              group: group.id,
              revision: plan.revision,
              expectedDay: group.day,
              key,
              steps: action === "save" ? rows : undefined,
            },
      );
      set(d);
      change(d.plan.steps);
      show(false);
    } catch (e) {
      fail(
        e instanceof Error
          ? courseLabel(e.message, locale)
          : ui("Ошибка соединения", "Connection failed", "连接失败"),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-16">
      {back}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">
          {ui("Учебный план", "Course plan", "教学计划")}
        </h1>
        <span className="rounded-full bg-muted px-3 py-1 text-sm">
          {phases[plan.phase]}
        </span>
      </div>
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <section className="space-y-4 rounded-2xl border bg-card p-5">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] items-end">
            <label className="min-w-0 text-sm">
              {ui("Группа", "Group", "小组")}
              <select
                className={input}
                aria-label={ui("Группа", "Group", "小组")}
                value={group.id}
                onChange={(e) => run("load", e.target.value)}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} · {g.term}
                  </option>
                ))}
              </select>
            </label>
            <div className="space-y-1 text-sm">
              <p className="text-muted-foreground">
                {ui("Календарь группы ·", "Group calendar ·", "小组日历 ·")}{" "}
                {label(1)} — {label(last)}
              </p>
              <p>
                {ui("Сейчас в группе", "Current group date", "小组当前日期")}{" "}
                <strong>{label(group.day)}</strong>
              </p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            {plan.phase === "draft"
              ? ui(
                  "Из черновика задания студентам не отправляются. Сохраните его, откройте предпросмотр и нажмите «Активировать план».",
                  "Drafts do not release assignments. Save the plan, open the preview and select “Activate plan”.",
                  "草稿不会布置作业。请保存计划，打开预览并点击“启用计划”。",
                )
              : plan.phase === "paused"
                ? ui(
                    "Автовыдача остановлена. Сохраните изменения и возобновите план из предпросмотра.",
                    "Automatic release is paused. Save your changes and resume the plan from the preview.",
                    "自动布置已暂停。请保存更改，并在预览中恢复计划。",
                  )
                : ui("План активен.", "Plan active.", "计划执行中。")}{" "}
            {ui(
              "Выдача идёт по календарю группы. Если перевести его вперёд, работы могут открыться раньше. Срок сдачи — до 23:59 по Москве.",
              "Assignments follow the group calendar. Advancing the calendar may release work early. Work is due by 23:59 Moscow time.",
              "作业按小组日历布置。快进日历可能提前开放作业。截止时间为莫斯科时间 23:59。",
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {plan.phase !== "active" && (
              <Button
                disabled={!dirty || rows.some((r) => r.day < 1 || r.day > last)}
                onClick={() => run("save")}
              >
                {ui("Сохранить план", "Save plan", "保存计划")}
              </Button>
            )}
            <Button variant="outline" onClick={() => show(!preview)}>
              {preview
                ? ui("К расписанию", "Back to schedule", "返回日程")
                : ui("Предпросмотр", "Preview", "预览")}
            </Button>
            {plan.phase === "active" ? (
              <>
                <Button onClick={() => run("pause")}>
                  {ui("Приостановить", "Pause", "暂停")}
                </Button>
                <Button variant="outline" onClick={() => run("retry")}>
                  {ui("Проверить выдачу", "Check releases", "检查布置情况")}
                </Button>
              </>
            ) : (
              preview && (
                <Button
                  disabled={dirty || !valid}
                  onClick={() =>
                    run(plan.phase === "paused" ? "resume" : "activate")
                  }
                >
                  {plan.phase === "paused"
                    ? ui("Возобновить", "Resume", "恢复")
                    : ui("Активировать план", "Activate plan", "启用计划")}
                </Button>
              )
            )}
            <Button variant="ghost" onClick={() => run("load", group.id)}>
              {ui("Обновить", "Refresh", "刷新")}
            </Button>
          </div>
          {plan.phase === "active" && (
            <p className="text-sm text-muted-foreground">
              {ui(
                "Для изменения будущих заданий приостановите выдачу. Уже выданные задания останутся доступны.",
                "Pause the plan to change future assignments. Work already released stays available.",
                "暂停计划后可编辑未来的作业。已布置的作业仍可查看。",
              )}
            </p>
          )}
          {dirty && (
            <p className="text-sm">
              {ui(
                "Есть несохранённые изменения. Перед активацией сохраните план.",
                "You have unsaved changes. Save the plan before activating it.",
                "存在未保存的更改，请先保存再启用计划。",
              )}
            </p>
          )}
          {preview && (
            <p className="text-sm">
              {ui("Шагов —", "Steps ·", "步骤 ·")} {rows.length}
              {ui(". Выдано —", ". Released ·", "。已布置 ·")}{" "}
              {rows.filter((r) => r.work).length}
              {ui(
                ". Ожидают выдачи на текущую дату —",
                ". Due for release now ·",
                "。当前待布置 ·",
              )}{" "}
              {
                rows.filter((r) => !r.work && !r.skipped && r.day <= group.day)
                  .length
              }
              .{" "}
              {valid && needsDate
                ? ui(
                    "Для просроченных шагов нужна новая дата. Остальные шаги будут выполнены по расписанию.",
                    "Set new dates for overdue steps. Other steps will run as scheduled.",
                    "请为已过期的步骤重新设置日期。其他步骤仍将按计划执行。",
                  )
                : valid
                  ? ui(
                      "Ошибок расписания нет.",
                      "No scheduling errors.",
                      "日程检查通过。",
                    )
                  : ui(
                      "Проверьте расписание перед запуском.",
                      "Check the schedule before activating.",
                      "启用前请检查日程。",
                    )}
            </p>
          )}
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
        </section>
        {!rows.length && (
          <section className="rounded-xl border border-dashed p-6 text-center space-y-3">
            <h2 className="text-lg font-semibold">
              {ui(
                "Соберите программу семестра",
                "Plan the semester",
                "制定学期计划",
              )}
            </h2>
            <p className="text-sm">
              {ui(
                "Добавьте задания по одному или выберите все девять вводных задач по реестру политиков. Студенты выполняют расчёты по своему варианту и заполняют поля ответа. По умолчанию интервал между работами составляет 10 дней. На сдачу даётся неделя в пределах семестра. Обе даты можно изменить.",
                "Add individual assignments or all nine introductory exercises on the politicians register. Students enter results calculated from their own data. By default, assignments open ten days apart and are due within a week, by the end of the semester. You can change both dates.",
                "可逐项添加作业，或一次添加政治人物名册的九道入门题。学生根据自己的版本计算并填写答案。默认每隔十天布置一次，在一周内提交，最迟不超过学期结束。两个日期都可修改。",
              )}
            </p>
            {editing && (
              <Button
                variant="outline"
                onClick={() =>
                  add(
                    [7, 8, 9, 3, 4, 1, 2, 5, 6].map(
                      (n) => "intro-v1-" + n + (n === 3 ? "-1" : ""),
                    ),
                  )
                }
              >
                {ui(
                  "Добавить 9 задач по реестру",
                  "Add 9 register exercises",
                  "添加九道名册练习",
                )}
              </Button>
            )}
          </section>
        )}
        {rows.map((r, i) => {
          const fixed = r.work || r.skipped;
          const before = rows.findIndex((p) => p.key === r.after);
          const earlier = rows.slice(0, i).filter((p) => !p.skipped);
          const hasPrior = earlier.length > 0 || !!r.after;
          const prior =
            before >= 0
              ? "«" + title(rows[before]) + "»"
              : ui("выбранную работу", "the selected assignment", "所选作业");
          const access = !r.after
            ? "date"
            : r.min === null
              ? "issued"
              : "graded";
          const restriction =
            access === "issued"
              ? ui(
                  "Сначала нужно выдать группе ",
                  "First release ",
                  "先布置 ",
                ) +
                prior +
                ui(
                  ". Ждать сдачи и оценки не нужно.",
                  ". No submission or grade is required.",
                  "。无需等待提交或评分。",
                )
              : access === "graded"
                ? ui(
                    "Каждый студент получит доступ, когда за ",
                    "Each student gets access once their grade for ",
                    "每位学生的以下作业 ",
                  ) +
                  prior +
                  ui(" у него будет ", " is ", " 成绩须为 ") +
                  (r.min === 0
                    ? ui(
                        "любая оценка.",
                        "any recorded grade.",
                        "任意已登记成绩。",
                      )
                    : ui("не менее ", "at least ", "至少 ") +
                      r.min +
                      ui(" из 10 баллов.", " out of 10.", " 分（满分 10）。"))
                : "";
          const status = r.work
            ? r.min === null
              ? ui("Выдано группе", "Released to the group", "已向全组布置")
              : ui(
                  "Выдано · доступ по оценке",
                  "Released · grade required",
                  "已布置 · 需满足成绩要求",
                )
            : r.skipped
              ? ui("Выдача пропущена", "Skipped", "已跳过")
              : issues[i].length
                ? ui("Проверьте настройки", "Check settings", "检查设置")
                : r.day > group.day
                  ? ui("Выдача ", "Release ", "布置 ") + label(r.day)
                  : plan.phase === "active"
                    ? ui("Ещё не выдано", "Not released yet", "尚未布置")
                    : plan.phase === "paused"
                      ? ui(
                          "Выдача при возобновлении",
                          "Release on resume",
                          "恢复计划时布置",
                        )
                      : ui(
                          "Выдача при запуске плана",
                          "Release on activation",
                          "启用计划时布置",
                        );
          const grading = r.optional
            ? ui(
                "Можно пропустить без долга. Полученная оценка войдёт в средний балл.",
                "Students may skip this work. A grade, if given, counts toward the average.",
                "学生可不提交此作业。如已评分，则计入平均分。",
              )
            : ui(
                "За несданную в срок работу появится долг.",
                "Missing the deadline counts as overdue work.",
                "截止前未提交将计为逾期未交。",
              );
          return (
            <section
              key={r.key}
              className="@container space-y-4 rounded-xl border bg-card p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-muted px-2 py-1 text-sm">
                  {i + 1}
                </span>
                <strong className="min-w-0 flex-1 basis-48 break-words">
                  {title(r)}
                </strong>
                <span className="rounded-lg bg-muted px-2 py-1 text-xs font-medium">
                  {status}
                </span>
                {editing && !fixed && (
                  <>
                    {(
                      [
                        [-1, ArrowUp, ui("Выше", "Move up", "上移")],
                        [1, ArrowDown, ui("Ниже", "Move down", "下移")],
                      ] as const
                    ).map(([delta, Icon, label]) => {
                      const to = i + delta;
                      return (
                        <Button
                          key={String(label)}
                          variant="ghost"
                          size="icon"
                          aria-label={String(label)}
                          disabled={!rows[to]}
                          onClick={() => move(i, to)}
                        >
                          <Icon />
                        </Button>
                      );
                    })}
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={ui("Убрать шаг", "Remove step", "移除步骤")}
                      onClick={() =>
                        change(rows.filter((x) => x.key !== r.key))
                      }
                    >
                      <Trash2 />
                    </Button>
                  </>
                )}
              </div>
              {editing && !fixed ? (
                <div className="grid grid-cols-2 gap-x-3 gap-y-4 text-sm items-end @min-[44rem]:grid-cols-12">
                  <label className="col-span-2 @min-[44rem]:col-span-6 min-w-0">
                    {ui("Задание", "Assignment", "作业")}
                    <select
                      aria-label={ui("Задание", "Assignment", "作业")}
                      className={input}
                      value={r.template}
                      onChange={(e) => {
                        const t = bank.find((t) => t.id === e.target.value)!;
                        schedule(
                          i,
                          Math.min(
                            last,
                            Math.max(
                              r.day || group.day,
                              t.worldDay ?? 1,
                              t.lastDay ?? 1,
                            ),
                          ),
                          t,
                        );
                      }}
                    >
                      {bank.map((b) => (
                        <option
                          key={b.id}
                          value={b.id}
                          data-version={b.templateVersion}
                          data-first={b.firstDay}
                          data-last={b.lastDay}
                          data-mode={b.submissionMode}
                        >
                          {b.title}
                          {b.originalLanguage
                            ? " · " + languageLabel(b.originalLanguage, locale)
                            : ""}
                          {b.submissionMode === "single_pdf" ? " · PDF" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="col-span-2 min-w-0 @min-[23rem]:col-span-1 @min-[44rem]:col-span-3">
                    {ui("Дата выдачи", "Release date", "布置日期")}
                    <CourseDateInput
                      origin={origin}
                      max={last}
                      day={r.day}
                      className={input}
                      onDay={(n) => schedule(i, n)}
                    />
                  </label>
                  <label className="col-span-2 min-w-0 @min-[23rem]:col-span-1 @min-[44rem]:col-span-3">
                    {ui("Срок сдачи", "Due date", "截止日期")}
                    <input
                      type="date"
                      className={input}
                      min={
                        r.day > 0 && r.day <= last && date(r.day) > group.today
                          ? date(r.day)
                          : group.today
                      }
                      max={group.end}
                      value={r.due}
                      onChange={(e) => update(i, { due: e.target.value })}
                    />
                  </label>
                  <div className="col-span-2 @min-[44rem]:col-span-12 flex flex-wrap gap-2 items-center text-xs">
                    <span className="text-muted-foreground">
                      {ui(
                        "Быстрый выбор даты выдачи",
                        "Quick release dates",
                        "快速选择布置日期",
                      )}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => schedule(i, group.day)}
                    >
                      {ui("При запуске", "On activation", "启用时")}
                    </Button>
                    {last >= 31 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-auto min-h-8 whitespace-normal text-left"
                        onClick={() => schedule(i, 31)}
                      >
                        {ui(
                          "Через 30 дней от начала курса ·",
                          "30 days after the course starts ·",
                          "开课 30 天后 ·",
                        )}{" "}
                        {label(31)}
                      </Button>
                    )}
                  </div>
                  <div className="col-span-2 @min-[44rem]:col-span-12 grid gap-4 @min-[38rem]:grid-cols-2 border-t pt-4 items-start">
                    <div className="min-w-0 space-y-1.5">
                      <label>
                        {ui("Нужно ли сдавать", "Submission", "是否必须提交")}
                        <select
                          className={input}
                          value={r.optional ? "optional" : "required"}
                          onChange={(e) =>
                            update(i, {
                              optional: e.target.value === "optional",
                            })
                          }
                        >
                          <option value="required">
                            {ui("Да, обязательно", "Required", "必交")}
                          </option>
                          <option value="optional">
                            {ui("По желанию", "Optional", "选交")}
                          </option>
                        </select>
                      </label>
                      <p className="text-sm text-muted-foreground">{grading}</p>
                    </div>
                    {hasPrior && (
                      <div className="min-w-0 space-y-1.5">
                        <label>
                          {ui(
                            "Когда открыть студентам",
                            "When students get access",
                            "开放条件",
                          )}
                          <select
                            className={input}
                            value={access}
                            onChange={(e) => {
                              const mode = e.target.value;
                              update(i, {
                                after:
                                  mode === "date"
                                    ? null
                                    : (r.after ?? earlier.at(-1)?.key ?? null),
                                min: mode === "graded" ? 0 : null,
                              });
                            }}
                          >
                            <option value="date">
                              {ui(
                                "Всей группе в дату выдачи",
                                "Everyone on the release date",
                                "布置当天向全组开放",
                              )}
                            </option>
                            {earlier.length > 0 && (
                              <option value="issued">
                                {ui(
                                  "После выдачи другой работы",
                                  "After another assignment is released",
                                  "布置另一份作业后",
                                )}
                              </option>
                            )}
                            {earlier.length > 0 && (
                              <option value="graded">
                                {ui(
                                  "После оценки за другую работу",
                                  "After another assignment is graded",
                                  "另一份作业评分后",
                                )}
                              </option>
                            )}
                            {!earlier.length && r.after && (
                              <option value={access}>
                                {ui(
                                  "Выберите новое правило",
                                  "Select a new rule",
                                  "选择新规则",
                                )}
                              </option>
                            )}
                          </select>
                        </label>
                        {!r.after && (
                          <p className="text-sm text-muted-foreground">
                            {ui(
                              "Сдача и оценки за другие работы не влияют на доступ.",
                              "Other submissions and grades do not affect access.",
                              "其他作业的提交和评分不影响开放。",
                            )}
                          </p>
                        )}
                      </div>
                    )}
                    {r.after && (
                      <>
                        <label className="min-w-0">
                          {r.min === null
                            ? ui(
                                "Какую работу выдать первой",
                                "Assignment to release first",
                                "先布置哪份作业",
                              )
                            : ui(
                                "За какую работу нужна оценка",
                                "Assignment requiring a grade",
                                "哪份作业需要成绩",
                              )}
                          <select
                            className={input}
                            value={r.after}
                            onChange={(e) =>
                              update(i, { after: e.target.value })
                            }
                          >
                            {!earlier.some((row) => row.key === r.after) && (
                              <option value={r.after} disabled>
                                {ui(
                                  "Выберите работу выше по списку",
                                  "Select an earlier assignment",
                                  "选择前面的作业",
                                )}
                              </option>
                            )}
                            {earlier.map((p) => (
                              <option key={p.key} value={p.key}>
                                {rows.indexOf(p) + 1}. {title(p)}
                              </option>
                            ))}
                          </select>
                        </label>
                        {r.min !== null && (
                          <label className="min-w-0">
                            {ui(
                              "Минимальная оценка",
                              "Minimum grade",
                              "最低分",
                            )}
                            <select
                              className={input}
                              value={r.min}
                              onChange={(e) =>
                                update(i, { min: Number(e.target.value) })
                              }
                            >
                              <option value="0">
                                {ui(
                                  "Любая выставленная оценка",
                                  "Any recorded grade",
                                  "任意已登记成绩",
                                )}
                              </option>
                              {Array.from({ length: 10 }, (_, v) => (
                                <option value={v + 1} key={v}>
                                  {v + 1} {ui("из 10", "out of 10", "/ 10")}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        <p className="@min-[38rem]:col-span-2 rounded-lg bg-muted/50 p-3 text-sm">
                          {restriction}{" "}
                          {ui(
                            "Доступ откроется не раньше даты выдачи. Срок сдачи останется прежним.",
                            "Access starts no earlier than the release date. The deadline stays the same.",
                            "最早在布置日开放。截止日期不变。",
                          )}
                        </p>
                      </>
                    )}
                  </div>
                  <label className="col-span-2 @min-[44rem]:col-span-12">
                    {ui(
                      "Комментарий студентам · по желанию",
                      "Comment for students · optional",
                      "给学生的留言 · 可选",
                    )}
                    <textarea
                      rows={2}
                      className={input + " h-auto min-h-16 resize-y"}
                      maxLength={2000}
                      value={r.note}
                      onChange={(e) => update(i, { note: e.target.value })}
                    />
                  </label>
                </div>
              ) : (
                <>
                  <p className="text-sm">
                    {ui("Выдача", "Release", "布置")}{" "}
                    {r.day > 0 && r.day <= last ? label(r.day) : "—"}{" "}
                    {ui("· сдача до", "· due", "· 截止")}{" "}
                    {r.due ? calendarLabel(r.due, locale) : "—"} ·{" "}
                    {r.optional
                      ? ui("По желанию", "Optional", "选交")
                      : ui("Сдать обязательно", "Required", "必交")}
                  </p>
                  {restriction && <p className="text-sm">{restriction}</p>}
                  <p className="text-sm text-muted-foreground">{grading}</p>
                  {r.note && <p className="break-words text-sm">{r.note}</p>}
                </>
              )}
              {issues[i].map((e) => (
                <p key={e} className="text-sm text-destructive">
                  {courseLabel(e, locale)}
                </p>
              ))}
              {!fixed && !dirty && plan.phase !== "draft" && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => run("release", r.key)}
                  >
                    {ui("Выдать сейчас", "Release now", "立即布置")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => run("skip", r.key)}
                  >
                    {ui("Пропустить", "Skip", "跳过")}
                  </Button>
                </div>
              )}
            </section>
          );
        })}
        {editing && (
          <Button
            variant="outline"
            disabled={rows.length >= 100}
            onClick={() => add([bank[0].id])}
          >
            <Plus />
            {ui("Добавить задание", "Add assignment", "添加作业")}
          </Button>
        )}
        <details className="rounded-xl border p-5">
          <summary className="cursor-pointer font-medium">
            {ui("История действий ·", "Activity ·", "操作记录 ·")}{" "}
            {events.length}
          </summary>
          {events.map((e, i) => (
            <p className="mt-3 border-t pt-3 text-sm" key={i}>
              {dateMSK(e.happened, locale)}{" "}
              {ui("· В группе", "· Group date", "· 小组日期")} {label(e.day)} ·{" "}
              {courseLabel(e.message, locale)}
            </p>
          ))}
        </details>
      </fieldset>
    </div>
  );
}
