"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, FileSpreadsheet, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDictionary } from "@/hooks/use-dictionary";
import {
  type GroupReport,
  display,
  rules,
  dateMSK,
  termLabel,
} from "@/lib/gradebook";

const api = "/api/homework/grades";
const format = (n: number | null) =>
  n === null ? "—" : n.toFixed(2).replace(".", ",");
const selectStyle = "h-9 min-w-0 rounded-md border bg-background px-3 text-sm";
export default function Grades() {
  const { locale } = useDictionary();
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
    fetch(api, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok)
          throw Error(
            r.status === 403
              ? "Журнал доступен только преподавателю."
              : "Не удалось загрузить журнал.",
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
  }, []);
  const group = groups?.find((g) => g.id === selected) ?? groups?.[0];
  async function download(id?: string) {
    start(true);
    fail("");
    try {
      const response = await fetch(
        api + "?format=xlsx" + (id ? "&group=" + id : ""),
        { cache: "no-store" },
      );
      if (!response.ok) throw Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await response.blob());
      a.download =
        "Катариум — " +
        (id ? group?.name + " " + group?.term : "Все группы") +
        ".xlsx";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      fail("Не удалось выгрузить Excel. Обновите журнал и повторите попытку.");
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
            : a.login.localeCompare(b.login, "ru"),
      ) ?? [];
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-5 pb-12">
      <Link
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        href={base}
      >
        <ArrowLeft size={16} />К заданиям
      </Link>
      <header className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-3xl font-bold">Журнал успеваемости</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => location.reload()}>
            <RefreshCw />
            Обновить
          </Button>
          {group && (
            <>
              <Button
                variant="outline"
                disabled={downloading}
                onClick={() => download()}
              >
                <FileSpreadsheet />
                Все группы в Excel
              </Button>
              <Button disabled={downloading} onClick={() => download(group.id)}>
                <FileSpreadsheet />
                {downloading ? "Подготовка…" : "Группа в Excel"}
              </Button>
            </>
          )}
        </div>
      </header>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {!groups && !error && <p>Загрузка журнала…</p>}
      {groups && !group && (
        <Link className="underline" href={"/" + locale + "/study"}>
          Создать первую группу
        </Link>
      )}
      {group && groups && (
        <>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label>
              Группа и семестр{" "}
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
                    {g.name} · {termLabel(g.term)}
                  </option>
                ))}
              </select>
            </label>
            <span className="text-muted-foreground">
              Студентов · {group.students.length} &nbsp; Заданий ·{" "}
              {group.works.length}
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ["Средний балл из 10", format(group.average)],
              ["Выставлено оценок", group.graded],
              ["На проверке", group.pending],
              ["Долги", group.debts],
            ].map(([name, n]) => (
              <div key={name} className="rounded-xl border bg-card p-4">
                <p className="text-sm text-muted-foreground">{name}</p>
                <p
                  className={
                    "mt-1 text-2xl font-semibold tabular-nums " +
                    (name === "Долги" && n ? "text-destructive" : "")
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
                aria-label="Найти студента"
                placeholder="Логин или номер варианта"
                className="max-w-64"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                className={selectStyle}
                aria-label="Статус"
                value={filter}
                onChange={(e) => filterBy(e.target.value)}
              >
                <option value="">Все студенты</option>
                <option value="debts">Есть долги</option>
                <option value="pending">Есть работы на проверке</option>
              </select>
              <select
                className={selectStyle}
                aria-label="Сортировка"
                value={sort}
                onChange={(e) => sortBy(e.target.value)}
              >
                <option value="login">По логину</option>
                <option value="average">Сначала высокий балл</option>
                <option value="debts">Сначала больше долгов</option>
              </select>
              <span className="ml-auto text-muted-foreground">
                Показано {visible.length} из {group.students.length}
              </span>
            </div>
            {!group.works.length && (
              <p className="px-4 pb-4 text-muted-foreground">
                У группы пока нет заданий.
              </p>
            )}
            <div className="overflow-auto max-h-[58vh]">
              <table className="w-full text-sm text-center tabular-nums">
                <thead className="sticky top-0 z-20 bg-muted">
                  <tr>
                    <th className="sticky left-0 z-10 bg-muted min-w-48 text-left p-4">
                      Студент
                    </th>
                    <th className="px-4">Средний</th>
                    <th className="px-4">Долги</th>
                    {group.works.map((w, i) => (
                      <th key={w.id} className="min-w-48 p-3">
                        <div className="max-w-60 break-words">
                          {i + 1}. {w.title}
                        </div>
                        <div className="font-normal text-xs text-muted-foreground mt-2">
                          до {dateMSK(w.due)} МСК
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
                          Вариант № {s.variant}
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
                            {display(c)}
                            {c.late && (
                              <span className="block text-xs font-normal">
                                Сдано позже срока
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
                      Вся группа
                    </th>
                    <td>{format(group.average)}</td>
                    <td>{group.debts}</td>
                    {group.works.map((w) => (
                      <td key={w.id}>
                        {format(w.average)}
                        <div className="text-xs font-normal">
                          Долгов · {w.debts}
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
                  ? "Нет совпадений."
                  : "В группе пока нет студентов."}
              </p>
            )}
          </section>
          <p className="text-sm text-muted-foreground">
            {rules} Нажмите на оценку или статус, чтобы открыть работу. Фильтры
            меняют только список на экране. Итоги и Excel охватывают всю группу.
          </p>
        </>
      )}
    </div>
  );
}
