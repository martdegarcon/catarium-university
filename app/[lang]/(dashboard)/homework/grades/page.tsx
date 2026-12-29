"use client";
import { courseLabel } from "@/lib/course-labels";
import { useUiText } from "@/hooks/use-ui-text";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, FileSpreadsheet, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDictionary } from "@/hooks/use-dictionary";
import {
  type GroupReport,
  display,
  gradeRules,
  dateMSK,
  termLabel,
} from "@/lib/gradebook";

const api = "/api/homework/grades";

const selectStyle = "h-9 min-w-0 rounded-md border bg-background px-3 text-sm";
export default function Grades() {
  const ui = useUiText();

  const { locale } = useDictionary();
  const format = (n: number | null) =>
    n === null
      ? "—"
      : n.toLocaleString(locale, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
  const base = "/" + locale + "/homework";
  const [groups, setGroups] = useState<GroupReport[]>(),
    [selected, pick] = useState(""),
    [error, fail] = useState(""),
    [query, search] = useState(""),
    [filter, filterBy] = useState(""),
    [sort, sortBy] = useState("login"),
    [downloading, start] = useState(false);
  useEffect(() => {
    let live = true;
    const params = new URLSearchParams(location.search);
    fetch(api + "?locale=" + locale, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok)
          throw Error(
            r.status === 403
              ? ui(
                  "Журнал доступен только преподавателю.",
                  "Only instructors can access the gradebook.",
                  "仅教师可查看成绩册。",
                )
              : ui(
                  "Не удалось загрузить журнал.",
                  "Could not load the gradebook.",
                  "无法加载成绩册。",
                ),
          );
        const data = await r.json();
        if (live) {
          setGroups(data.groups);
          pick(params.get("group") ?? "");
        }
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [locale, ui]);
  const group = groups?.find((g) => g.id === selected) ?? groups?.[0];
  async function download(id?: string) {
    start(true);
    fail("");
    try {
      const response = await fetch(
        api + "?format=xlsx&locale=" + locale + (id ? "&group=" + id : ""),
        { cache: "no-store" },
      );
      if (!response.ok) throw Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await response.blob());
      a.download =
        ui("Катариум — ", "Catarium — ", "Catarium — ") +
        (id
          ? group?.name + " " + group?.term
          : ui("Все группы", "All groups", "全部小组")) +
        ".xlsx";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      fail(
        ui(
          "Не удалось выгрузить Excel. Обновите журнал и повторите попытку.",
          "Excel export failed. Refresh the gradebook and try again.",
          "Excel 导出失败。请刷新成绩册后重试。",
        ),
      );
    } finally {
      start(false);
    }
  }
  const visible =
    group?.students
      .filter(
        (s) =>
          (!filter || (filter === "debts" ? s.debts > 0 : s.pending > 0)) &&
          (s.login.toLowerCase().includes(query.trim().toLowerCase()) ||
            String(s.variant) === query.trim()),
      )
      .sort((a, b) =>
        sort === "debts"
          ? b.debts - a.debts
          : sort === "average"
            ? (b.average ?? -1) - (a.average ?? -1)
            : a.login.localeCompare(b.login, locale),
      ) ?? [];
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-5 pb-12">
      <Link
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        href={base}
      >
        <ArrowLeft size={16} />
        {ui("К заданиям", "Assignments", "返回作业")}
      </Link>
      <header className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-3xl font-bold">
          {ui("Журнал успеваемости", "Gradebook", "成绩册")}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => location.reload()}>
            <RefreshCw />
            {ui("Обновить", "Refresh", "刷新")}
          </Button>
          {group && (
            <>
              <Button
                variant="outline"
                disabled={downloading}
                onClick={() => download()}
              >
                <FileSpreadsheet />
                {ui(
                  "Все группы в Excel",
                  "Export all groups to Excel",
                  "导出全部小组到 Excel",
                )}
              </Button>
              <Button disabled={downloading} onClick={() => download(group.id)}>
                <FileSpreadsheet />
                {downloading
                  ? ui("Подготовка…", "Preparing…", "正在准备…")
                  : ui(
                      "Группа в Excel",
                      "Export group to Excel",
                      "导出本组到 Excel",
                    )}
              </Button>
            </>
          )}
        </div>
      </header>
      {error && (
        <p role="alert" className="text-destructive">
          {courseLabel(error, locale)}
        </p>
      )}
      {!groups && !error && (
        <p>
          {ui("Загрузка журнала…", "Loading gradebook…", "正在加载成绩册…")}
        </p>
      )}
      {groups && !group && (
        <Link className="underline" href={"/" + locale + "/study"}>
          {ui(
            "Создать первую группу",
            "Create your first group",
            "创建第一个小组",
          )}
        </Link>
      )}
      {group && groups && (
        <>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label>
              {ui("Группа и семестр", "Group and semester", "小组与学期")}{" "}
              <select
                className={selectStyle + " ml-2 max-w-lg"}
                value={group.id}
                onChange={(e) => {
                  pick(e.target.value);
                  search("");
                  filterBy("");
                  history.replaceState(
                    history.state,
                    "",
                    "?group=" + e.target.value,
                  );
                }}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} · {termLabel(g.term, locale)}
                  </option>
                ))}
              </select>
            </label>
            <span className="text-muted-foreground">
              {ui("Студентов ·", "Students ·", "学生 ·")}{" "}
              {group.students.length}{" "}
              {ui("  Заданий ·", "  Assignments ·", "  作业 ·")}{" "}
              {group.works.length}
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              [
                ui(
                  "Средний балл из 10",
                  "Average out of 10",
                  "平均分（满分 10）",
                ),
                format(group.average),
              ],
              [ui("Выставлено оценок", "Graded", "已评分"), group.graded],
              [ui("На проверке", "Awaiting review", "待批改"), group.pending],
              [ui("Долги", "Overdue", "逾期未交"), group.debts],
            ].map(([name, n]) => (
              <div key={name} className="rounded-xl border bg-card p-4">
                <p className="text-sm text-muted-foreground">{name}</p>
                <p
                  className={
                    "mt-1 text-2xl font-semibold tabular-nums " +
                    (name === ui("Долги", "Overdue", "逾期未交") && n
                      ? "text-destructive"
                      : "")
                  }
                >
                  {n}
                </p>
              </div>
            ))}
          </div>
          <section className="min-w-0 rounded-xl border bg-card overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 p-4 text-sm">
              <Input
                aria-label={ui("Найти студента", "Find a student", "查找学生")}
                placeholder={ui(
                  "Логин или номер варианта",
                  "Username or variant number",
                  "用户名或版本号",
                )}
                className="max-w-64"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                className={selectStyle}
                aria-label={ui("Статус", "Status", "状态")}
                value={filter}
                onChange={(e) => filterBy(e.target.value)}
              >
                <option value="">
                  {ui("Все студенты", "All students", "全部学生")}
                </option>
                <option value="debts">
                  {ui("Есть долги", "With overdue work", "有逾期作业")}
                </option>
                <option value="pending">
                  {ui(
                    "Есть работы на проверке",
                    "With work awaiting review",
                    "有待批改的作业",
                  )}
                </option>
              </select>
              <select
                className={selectStyle}
                aria-label={ui("Сортировка", "Sort by", "排序")}
                value={sort}
                onChange={(e) => sortBy(e.target.value)}
              >
                <option value="login">
                  {ui("По логину", "Username", "用户名")}
                </option>
                <option value="average">
                  {ui(
                    "Сначала высокий балл",
                    "Highest grade first",
                    "成绩从高到低",
                  )}
                </option>
                <option value="debts">
                  {ui(
                    "Сначала больше долгов",
                    "Most overdue first",
                    "逾期作业从多到少",
                  )}
                </option>
              </select>
              <span className="ml-auto text-muted-foreground">
                {ui("Показано", "Showing", "显示")} {visible.length}{" "}
                {ui("из", "of", "/")} {group.students.length}
              </span>
            </div>
            {!group.works.length && (
              <p className="px-4 pb-4 text-muted-foreground">
                {ui(
                  "У группы пока нет заданий.",
                  "This group has no assignments yet.",
                  "该小组暂无作业。",
                )}
              </p>
            )}
            <div className="overflow-auto max-h-[58vh]">
              <table className="w-full text-sm text-center tabular-nums">
                <thead className="sticky top-0 z-20 bg-muted">
                  <tr>
                    <th className="sticky left-0 z-10 bg-muted min-w-48 text-left p-4">
                      {ui("Студент", "Student", "学生")}
                    </th>
                    <th className="px-4">
                      {ui("Средний", "Average", "平均分")}
                    </th>
                    <th className="px-4">
                      {ui("Долги", "Overdue", "逾期未交")}
                    </th>
                    {group.works.map((w, i) => (
                      <th key={w.id} className="min-w-48 p-3">
                        <div className="max-w-60 break-words">
                          {i + 1}. {w.title}
                        </div>
                        <div className="font-normal text-xs text-muted-foreground mt-2">
                          {ui("до", "due", "截止")} {dateMSK(w.due, locale)}{" "}
                          {ui("МСК", "MSK", "莫斯科时间")}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((s) => (
                    <tr key={s.id} className="border-t hover:bg-muted/40">
                      <th className="sticky left-0 bg-card p-3 text-left break-all">
                        {s.login}
                        <div className="font-normal text-xs text-muted-foreground">
                          {ui("Вариант №", "Variant", "版本")} {s.variant}
                        </div>
                      </th>
                      <td className="font-semibold">{format(s.average)}</td>
                      <td
                        className={
                          s.debts ? "text-destructive font-semibold" : ""
                        }
                      >
                        {s.debts}
                      </td>
                      {s.cells.map((c, i) => (
                        <td key={group.works[i].id} className="p-2">
                          <Link
                            prefetch={false}
                            href={
                              base +
                              "?work=" +
                              group.works[i].id +
                              "&assignment=" +
                              s.id
                            }
                            className={
                              "block rounded-lg px-2 py-2 hover:underline " +
                              (c.debt
                                ? "text-destructive bg-destructive/10"
                                : c.grade !== null
                                  ? "bg-emerald-500/10 font-semibold"
                                  : c.state === "submitted"
                                    ? "bg-sky-500/15"
                                    : "text-muted-foreground")
                            }
                          >
                            {display(c, locale)}
                            {c.late && (
                              <span className="block text-xs font-normal">
                                {ui(
                                  "Сдано позже срока",
                                  "Submitted late",
                                  "逾期提交",
                                )}
                              </span>
                            )}
                          </Link>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t font-semibold bg-muted">
                  <tr>
                    <th className="sticky left-0 p-4 bg-muted text-left">
                      {ui("Вся группа", "Entire group", "全组")}
                    </th>
                    <td>{format(group.average)}</td>
                    <td>{group.debts}</td>
                    {group.works.map((w) => (
                      <td key={w.id}>
                        {format(w.average)}
                        <div className="text-xs font-normal">
                          {ui("Долгов ·", "Overdue ·", "逾期未交 ·")} {w.debts}
                        </div>
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
            {!visible.length && (
              <p className="p-4">
                {group.students.length
                  ? ui("Нет совпадений.", "No matches.", "无匹配结果。")
                  : ui(
                      "В группе пока нет студентов.",
                      "This group has no students yet.",
                      "该小组暂无学生。",
                    )}
              </p>
            )}
          </section>
          <p className="text-sm text-muted-foreground">
            {gradeRules(locale)}{" "}
            {ui(
              "Нажмите на оценку или статус, чтобы открыть работу. Фильтры меняют только список на экране. Итоги и Excel охватывают всю группу.",
              "Select a grade or status to open the submission. Filters only affect this view. Totals and Excel exports cover the entire group.",
              "点击成绩或状态可查看作业。筛选仅影响当前列表，统计与 Excel 导出均包含整个小组。",
            )}
          </p>
        </>
      )}
    </div>
  );
}
