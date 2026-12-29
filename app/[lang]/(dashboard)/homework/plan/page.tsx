"use client";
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
const phases = { draft: "Черновик", paused: "На паузе", active: "Активен" };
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
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, []);
  const back = (
    <Link
      href={"/" + locale + "/homework"}
      className="inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 text-sm hover:bg-muted"
    >
      <ArrowLeft size={16} />
      Журнал заданий
    </Link>
  );
  if (!data?.group)
    return (
      <div className="space-y-4">
        {back}
        <p>
          {error ||
            (data
              ? "Создайте учебную группу в разделе «Учёба»."
              : "Загрузка программы…")}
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
  const issues = checkPlan(group, bank, rows, taken);
  const needsDate = issues.some((i) => i.includes(expired));
  const valid =
    rows.length > 0 && !issues.some((i) => i.some((e) => e !== expired));
  const editing = plan.phase !== "active" && !preview;
  const title = (r: Entry) =>
    bank.find((b) => b.id === r.template)?.title ?? "Недоступное задание";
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
      !confirm("Отменить несохранённые изменения?")
    )
      return;
    if (
      action === "skip" &&
      !confirm(
        "Пропустить этот шаг без выдачи? Вернуть его можно будет новым шагом.",
      )
    )
      return;
    if (
      action === "release" &&
      !confirm(
        "Опубликовать задание сейчас, вне расписания? Условие по оценке сохранится.",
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
      fail(e instanceof Error ? e.message : "Ошибка соединения");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-16">
      {back}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">Учебный план</h1>
        <span className="rounded-full bg-muted px-3 py-1 text-sm">
          {phases[plan.phase]}
        </span>
      </div>
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <section className="space-y-4 rounded-2xl border bg-card p-5">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] items-end">
            <label className="min-w-0 text-sm">
              Группа
              <select
                className={input}
                aria-label="Группа"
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
                Календарь группы · {label(1)} — {label(last)}
              </p>
              <p>
                Сейчас в группе <strong>{label(group.day)}</strong>
              </p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            {plan.phase === "draft"
              ? "Из черновика задания студентам не отправляются. Сохраните его, откройте предпросмотр и нажмите «Активировать план»."
              : plan.phase === "paused"
                ? "Автовыдача остановлена. Сохраните изменения и возобновите план из предпросмотра."
                : "План активен."}{" "}
            Выдача идёт по календарю группы. Если перевести его вперёд, работы
            могут открыться раньше. Срок сдачи — до 23:59 по Москве.
          </p>
          <div className="flex flex-wrap gap-2">
            {plan.phase !== "active" && (
              <Button
                disabled={!dirty || rows.some((r) => r.day < 1 || r.day > last)}
                onClick={() => run("save")}
              >
                Сохранить план
              </Button>
            )}
            <Button variant="outline" onClick={() => show(!preview)}>
              {preview ? "К расписанию" : "Предпросмотр"}
            </Button>
            {plan.phase === "active" ? (
              <>
                <Button onClick={() => run("pause")}>Приостановить</Button>
                <Button variant="outline" onClick={() => run("retry")}>
                  Проверить выдачу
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
                    ? "Возобновить"
                    : "Активировать план"}
                </Button>
              )
            )}
            <Button variant="ghost" onClick={() => run("load", group.id)}>
              Обновить
            </Button>
          </div>
          {plan.phase === "active" && (
            <p className="text-sm text-muted-foreground">
              Для изменения будущих заданий приостановите выдачу. Уже выданные
              задания останутся доступны.
            </p>
          )}
          {dirty && (
            <p className="text-sm">
              Есть несохранённые изменения. Перед активацией сохраните план.
            </p>
          )}
          {preview && (
            <p className="text-sm">
              Шагов — {rows.length}. Выдано —{" "}
              {rows.filter((r) => r.work).length}. Ожидают выдачи на текущую
              дату —{" "}
              {
                rows.filter((r) => !r.work && !r.skipped && r.day <= group.day)
                  .length
              }
              .{" "}
              {valid && needsDate
                ? "Для просроченных шагов нужна новая дата. Остальные шаги будут выполнены по расписанию."
                : valid
                  ? "Ошибок расписания нет."
                  : "Проверьте расписание перед запуском."}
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
              Соберите программу семестра
            </h2>
            <p className="text-sm">
              Добавьте задания по одному или выберите все девять вводных задач
              по реестру политиков. Студенты выполняют расчёты по своему
              варианту и заполняют поля ответа. По умолчанию интервал между
              работами составляет 10 дней. На сдачу даётся неделя в пределах
              семестра. Обе даты можно изменить.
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
                Добавить 9 задач по реестру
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
            before >= 0 ? "«" + title(rows[before]) + "»" : "выбранную работу";
          const access = !r.after
            ? "date"
            : r.min === null
              ? "issued"
              : "graded";
          const restriction =
            access === "issued"
              ? "Сначала нужно выдать группе " +
                prior +
                ". Ждать сдачи и оценки не нужно."
              : access === "graded"
                ? "Каждый студент получит доступ, когда за " +
                  prior +
                  " у него будет " +
                  (r.min === 0
                    ? "любая оценка."
                    : "не менее " + r.min + " из 10 баллов.")
                : "";
          const status = r.work
            ? r.min === null
              ? "Выдано группе"
              : "Выдано · доступ по оценке"
            : r.skipped
              ? "Выдача пропущена"
              : issues[i].length
                ? "Проверьте настройки"
                : r.day > group.day
                  ? "Выдача " + label(r.day)
                  : plan.phase === "active"
                    ? "Ещё не выдано"
                    : plan.phase === "paused"
                      ? "Выдача при возобновлении"
                      : "Выдача при запуске плана";
          const grading = r.optional
            ? "Можно пропустить без долга. Полученная оценка войдёт в средний балл."
            : "За несданную в срок работу появится долг.";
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
                        [-1, ArrowUp, "Выше"],
                        [1, ArrowDown, "Ниже"],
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
                      aria-label="Убрать шаг"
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
                    Задание
                    <select
                      aria-label="Задание"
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
                    Дата выдачи
                    <CourseDateInput
                      origin={origin}
                      max={last}
                      day={r.day}
                      className={input}
                      onDay={(n) => schedule(i, n)}
                    />
                  </label>
                  <label className="col-span-2 min-w-0 @min-[23rem]:col-span-1 @min-[44rem]:col-span-3">
                    Срок сдачи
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
                      Быстрый выбор даты выдачи
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => schedule(i, group.day)}
                    >
                      При запуске
                    </Button>
                    {last >= 31 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-auto min-h-8 whitespace-normal text-left"
                        onClick={() => schedule(i, 31)}
                      >
                        Через 30 дней от начала курса · {label(31)}
                      </Button>
                    )}
                  </div>
                  <div className="col-span-2 @min-[44rem]:col-span-12 grid gap-4 @min-[38rem]:grid-cols-2 border-t pt-4 items-start">
                    <div className="min-w-0 space-y-1.5">
                      <label>
                        Нужно ли сдавать
                        <select
                          className={input}
                          value={r.optional ? "optional" : "required"}
                          onChange={(e) =>
                            update(i, {
                              optional: e.target.value === "optional",
                            })
                          }
                        >
                          <option value="required">Да, обязательно</option>
                          <option value="optional">По желанию</option>
                        </select>
                      </label>
                      <p className="text-sm text-muted-foreground">{grading}</p>
                    </div>
                    {hasPrior && (
                      <div className="min-w-0 space-y-1.5">
                        <label>
                          Когда открыть студентам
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
                              Всей группе в дату выдачи
                            </option>
                            {earlier.length > 0 && (
                              <option value="issued">
                                После выдачи другой работы
                              </option>
                            )}
                            {earlier.length > 0 && (
                              <option value="graded">
                                После оценки за другую работу
                              </option>
                            )}
                            {!earlier.length && r.after && (
                              <option value={access}>
                                Выберите новое правило
                              </option>
                            )}
                          </select>
                        </label>
                        {!r.after && (
                          <p className="text-sm text-muted-foreground">
                            Сдача и оценки за другие работы не влияют на доступ.
                          </p>
                        )}
                      </div>
                    )}
                    {r.after && (
                      <>
                        <label className="min-w-0">
                          {r.min === null
                            ? "Какую работу выдать первой"
                            : "За какую работу нужна оценка"}
                          <select
                            className={input}
                            value={r.after}
                            onChange={(e) =>
                              update(i, { after: e.target.value })
                            }
                          >
                            {!earlier.some((row) => row.key === r.after) && (
                              <option value={r.after} disabled>
                                Выберите работу выше по списку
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
                            Минимальная оценка
                            <select
                              className={input}
                              value={r.min}
                              onChange={(e) =>
                                update(i, { min: Number(e.target.value) })
                              }
                            >
                              <option value="0">
                                Любая выставленная оценка
                              </option>
                              {Array.from({ length: 10 }, (_, v) => (
                                <option value={v + 1} key={v}>
                                  {v + 1} из 10
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        <p className="@min-[38rem]:col-span-2 rounded-lg bg-muted/50 p-3 text-sm">
                          {restriction} Доступ откроется не раньше даты выдачи.
                          Срок сдачи останется прежним.
                        </p>
                      </>
                    )}
                  </div>
                  <label className="col-span-2 @min-[44rem]:col-span-12">
                    Комментарий студентам · по желанию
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
                    Выдача {r.day > 0 && r.day <= last ? label(r.day) : "—"} ·
                    сдача до {r.due ? calendarLabel(r.due, locale) : "—"} ·{" "}
                    {r.optional ? "По желанию" : "Сдать обязательно"}
                  </p>
                  {restriction && <p className="text-sm">{restriction}</p>}
                  <p className="text-sm text-muted-foreground">{grading}</p>
                  {r.note && <p className="break-words text-sm">{r.note}</p>}
                </>
              )}
              {issues[i].map((e) => (
                <p key={e} className="text-sm text-destructive">
                  {e}
                </p>
              ))}
              {!fixed && !dirty && plan.phase !== "draft" && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => run("release", r.key)}
                  >
                    Выдать сейчас
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => run("skip", r.key)}
                  >
                    Пропустить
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
            Добавить задание
          </Button>
        )}
        <details className="rounded-xl border p-5">
          <summary className="cursor-pointer font-medium">
            История действий · {events.length}
          </summary>
          {events.map((e, i) => (
            <p className="mt-3 border-t pt-3 text-sm" key={i}>
              {dateMSK(e.happened)} · В группе {label(e.day)} · {e.message}
            </p>
          ))}
        </details>
      </fieldset>
    </div>
  );
}
