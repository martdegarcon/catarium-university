"use client";
import { useUiText } from "@/hooks/use-ui-text";

import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  MessageSquareText,
  GraduationCap,
} from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { Input } from "@/components/ui/input";
import { useDictionary } from "@/hooks/use-dictionary";
import {
  dateMSK,
  gradeStatus,
  statusText,
  summarize,
  termLabel,
} from "@/lib/gradebook";
import type { Work } from "./page";

export type Enrollment = {
  id: string;
  term: string;
  name: string;
  teacher: string;
  variant_no: number;
};
export const defaults = { period: "", query: "", status: "all" };
const options = {
  all: "Все задания",
  todo: "К сдаче",
  debt: "Долги",
  draft: "Черновики",
  returned: "На доработке",
  submitted: "На проверке",
  graded: "С оценкой",
  comments: "С комментариями",
};
const input =
  "h-9 min-w-0 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30";
export function StudentDashboard({
  works,
  active,
  enrollments,
  login,
  view,
  update,
  open,
}: {
  works: Work[];
  active: string | null;
  enrollments: Enrollment[];
  login: string;
  view: typeof defaults;
  update: (next: typeof defaults) => void;
  open: (id: string) => void;
}) {
  const ui = useUiText();

  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) => ({ ru, en, zh })[locale];
  const filters: Record<string, string> = {
    all: t(options.all, "All assignments", "全部作业"),
    todo: t(options.todo, "To submit", "待提交"),
    debt: t(options.debt, "Overdue", "逾期"),
    graded: t(options.graded, "With grades", "已评分"),
    draft: t(options.draft, "Drafts", "草稿"),
    comments: t(options.comments, "With feedback", "有评语"),
    submitted: statusText("submitted", locale),
    returned: statusText("returned", locale),
  };
  const zone = t("МСК", "MSK", "莫斯科时间");
  const { data: profile } = useProfile();
  const period = view.period || active || "all";
  const enrollment = enrollments.find((a) => a.id === period);
  const rows = works
    .filter((w) => period === "all" || w.students[0]?.assignment === period)
    .map((w) => {
      const student = w.students[0],
        last = student.history[0];
      const status = gradeStatus(w.overdue && !w.optional, last);
      const comments = student.history.filter((a) => a.comment?.trim());
      const todo = status.state !== "graded" && status.state !== "submitted";
      return {
        ...status,
        w,
        comments,
        todo,
        editable: !student.unavailable && student.assignment === active && todo,
        late: !!last?.late,
      };
    })
    .sort(
      (a, b) =>
        Number(b.editable) - Number(a.editable) ||
        Number(b.todo) - Number(a.todo) ||
        (a.todo ? 1 : -1) * (Date.parse(a.w.due_at) - Date.parse(b.w.due_at)),
    );
  const summary = summarize(rows);
  const next = rows.find((r) => r.editable && !r.debt);
  const show = rows.filter((r) => {
    const status = view.status;
    if (
      status !== "all" &&
      !(status === "debt"
        ? r.debt
        : status === "comments"
          ? r.comments.length
          : status === "todo"
            ? r.todo
            : r.state === status)
    )
      return false;
    return [r.w.spec.title, r.w.name, ...r.comments.map((a) => a.comment)]
      .join(" ")
      .toLocaleLowerCase()
      .includes(view.query.trim().toLocaleLowerCase());
  });
  const cards = [
    {
      label: statusText("graded", locale),
      value: summary.graded,
      caption: t(ui("из ", "of ", "/ "), "of ", "/ ") + rows.length,
      key: "graded",
    },
    {
      label: filters.submitted,
      value: summary.pending,
      caption: "",
      key: "submitted",
    },
    { label: filters.debt, value: summary.debts, caption: "", key: "debt" },
  ];
  return (
    <div className="@container space-y-5">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-3">
          <GraduationCap className="text-muted-foreground" />
          <div>
            <p className="font-semibold">
              {profile?.givenName
                ? [profile.givenName, profile.surname].join(" ")
                : login}
            </p>
            {enrollment && (
              <p className="text-sm text-muted-foreground">
                {period !== active &&
                  enrollment.name +
                    ui(" · Вариант № ", " · Variant ", " · 版本 ") +
                    enrollment.variant_no +
                    " · "}
                {t("Преподаватель", "Teacher", "教师")} {enrollment.teacher}
              </p>
            )}
          </div>
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-2">
          {(enrollments.length > 1 || (!active && enrollments.length > 0)) && (
            <select
              aria-label={ui("Семестр", "Semester", "学期")}
              className={input}
              value={period}
              onChange={(e) => update({ ...defaults, period: e.target.value })}
            >
              <option value="all">
                {ui("Все семестры", "All semesters", "全部学期")}
              </option>
              {enrollments.map((a) => (
                <option value={a.id} key={a.id}>
                  {termLabel(a.term, locale)}
                  {a.id === active
                    ? ui(" · активный", " · active", " · 当前")
                    : ""}
                </option>
              ))}
            </select>
          )}
          {!active && (
            <Link className="text-sm underline" href={"/" + locale + "/study"}>
              {ui("Вступить в группу", "Join a group", "加入小组")}
            </Link>
          )}
        </div>
      </div>
      {rows.length > 0 && (
        <div className="grid grid-cols-3 gap-2 @lg:gap-3">
          {cards.map((card) => (
            <button
              key={card.label}
              aria-pressed={view.status === card.key}
              className="min-w-0 rounded-xl border p-2.5 @lg:p-4 bg-card text-left [overflow-wrap:anywhere] hover:bg-muted/50 aria-pressed:border-primary aria-pressed:bg-muted"
              onClick={() =>
                update({
                  ...view,
                  status: view.status === card.key ? "all" : card.key,
                  query: "",
                })
              }
            >
              <span className="text-sm text-muted-foreground">
                {card.label}
              </span>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
                <strong
                  className={
                    "text-3xl tabular-nums " +
                    (card.key === "debt" && card.value
                      ? "text-destructive"
                      : "")
                  }
                >
                  {card.value}
                </strong>
                <span className="text-xs text-muted-foreground">
                  {card.caption}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
      {next && (
        <button
          className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-xl border bg-muted/40 p-4 text-left hover:bg-muted @2xl:grid-cols-[auto_minmax(0,1fr)_auto_auto]"
          onClick={() => open(next.w.id)}
        >
          <CalendarClock className="shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="text-sm text-muted-foreground">
              {t("Ближайший срок сдачи", "Next deadline", "最近截止日期")}
            </span>
            <p className="font-semibold break-words">
              {next.w.spec.title}
              {next.w.optional
                ? ui(" · Дополнительное", " · Optional", " · 选交")
                : ""}
            </p>
          </div>
          <span className="col-start-2 text-sm font-medium @2xl:col-start-auto @2xl:text-base">
            {dateMSK(next.w.due_at, locale)} {zone}
          </span>
          <ArrowRight
            size={18}
            className="col-start-3 row-start-1 @2xl:col-auto @2xl:row-auto"
          />
        </button>
      )}
      <section className="rounded-2xl border bg-card">
        <header className="grid grid-cols-1 items-center gap-3 p-4 @lg:grid-cols-[minmax(0,1fr)_auto] @3xl:grid-cols-[minmax(0,1fr)_18rem_auto]">
          <h2 className="text-lg font-semibold @lg:col-span-2 @3xl:col-span-1">
            {t("Мои задания", "My assignments", "我的作业")}
            {rows.length > 0 &&
              " · " +
                (show.length === rows.length
                  ? rows.length
                  : show.length +
                    t(ui(" из ", " of ", " / "), " of ", " / ") +
                    rows.length)}
          </h2>
          {rows.length > 0 && (
            <>
              <Input
                className="text-sm"
                aria-label={t(
                  "Поиск по заданиям и комментариям",
                  "Search assignments and feedback",
                  "搜索作业和评语",
                )}
                placeholder={t(
                  "Задание или комментарий",
                  "Assignment or feedback",
                  "作业或评语",
                )}
                value={view.query}
                onChange={(e) => update({ ...view, query: e.target.value })}
              />
              <select
                className={input + " w-full @lg:w-auto"}
                aria-label={t(
                  "Фильтр заданий",
                  "Filter assignments",
                  "筛选作业",
                )}
                value={view.status}
                onChange={(e) => update({ ...view, status: e.target.value })}
              >
                {Object.entries(filters).map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
              </select>
            </>
          )}
        </header>
        {!show.length && (
          <div className="border-t px-5 py-10 text-center text-muted-foreground">
            {!rows.length ? (
              ui("Пока нет заданий.", "No assignments yet.", "暂无作业。")
            ) : (
              <>
                {view.status === "debt" && !summary.debts
                  ? ui("Долгов нет.", "No overdue work.", "没有逾期作业。")
                  : ui(
                      "Нет подходящих заданий.",
                      "No matching assignments.",
                      "无匹配的作业。",
                    )}{" "}
                <button
                  className="underline"
                  onClick={() => update({ ...defaults, period })}
                >
                  {ui("Сбросить фильтры", "Clear filters", "清除筛选")}
                </button>
              </>
            )}
          </div>
        )}
        {show.map(({ w, comments, state, grade, debt, editable, late }) => (
          <article key={w.id} className="border-t p-4 space-y-3">
            <button
              className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-left @3xl:grid-cols-[minmax(0,1fr)_10.5rem_9.5rem_5rem_6.5rem]"
              onClick={() => open(w.id)}
            >
              <span className="col-span-2 min-w-0 @3xl:col-span-1">
                <span className="block font-medium break-words group-hover:underline">
                  {w.spec.title}
                  {w.optional
                    ? ui(" · Дополнительное", " · Optional", " · 选交")
                    : ""}
                </span>
                {period === "all" && (
                  <span className="text-xs text-muted-foreground">
                    {w.name} · {termLabel(w.term, locale)}
                  </span>
                )}
              </span>
              <span className="text-sm">
                <span className="block text-xs text-muted-foreground">
                  {t("Срок сдачи", "Due", "截止日期")} · {zone}
                </span>
                {dateMSK(w.due_at, locale)}
              </span>
              <span
                className={
                  "text-sm " +
                  (debt
                    ? "text-destructive font-medium"
                    : state === "submitted"
                      ? "text-sky-700 dark:text-sky-300"
                      : "text-muted-foreground")
                }
              >
                {debt ? ui("Долг · ", "Overdue · ", "逾期未交 · ") : ""}
                {w.students[0]?.unavailable
                  ? ui(
                      "Временно недоступно",
                      "Temporarily unavailable",
                      "暂时不可用",
                    )
                  : statusText(state, locale)}
                {late && (
                  <span className="block text-xs">
                    {ui("Сдано позже срока", "Submitted late", "逾期提交")}
                  </span>
                )}
              </span>
              <strong className="tabular-nums @3xl:text-center">
                {grade === null ? "—" : grade + " / 10"}
              </strong>
              <span className="flex justify-end gap-1 items-center text-sm">
                {editable
                  ? state === "draft"
                    ? t("Продолжить", "Continue", "继续")
                    : state === "returned"
                      ? t("Исправить", "Revise", "修改")
                      : t("К заданию", "View task", "查看作业")
                  : t("Открыть", "Open", "打开")}
                <ArrowRight size={15} />
              </span>
            </button>
            {comments.length > 0 && (
              <div className="rounded-lg bg-muted/50 text-sm px-4 py-3 space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MessageSquareText size={16} />
                  {t(
                    "Комментарий преподавателя · попытка",
                    "Teacher feedback · Attempt",
                    "教师评语 · 第",
                  )}{" "}
                  {comments[0].attempt}
                  {comments[0].reviewed_at &&
                    " · " +
                      dateMSK(comments[0].reviewed_at, locale) +
                      " " +
                      zone}
                </div>
                <p className="whitespace-pre-wrap break-words">
                  {comments[0].comment}
                </p>
                {comments.length > 1 && (
                  <details>
                    <summary className="cursor-pointer">
                      {t(
                        "Предыдущие комментарии",
                        "Previous feedback",
                        "历史评语",
                      )}{" "}
                      · {comments.length - 1}
                    </summary>
                    {comments.slice(1).map((a) => (
                      <p
                        key={a.attempt}
                        className="mt-2 whitespace-pre-wrap break-words"
                      >
                        {ui("Попытка", "Attempt", "提交次数")} {a.attempt} ·{" "}
                        {a.comment}
                      </p>
                    ))}
                  </details>
                )}
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
