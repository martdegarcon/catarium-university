"use client";
import { ScenarioPanel } from "./scenario-panel";
import { CrisisPanel, type EventGroup } from "./crisis-panel";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  CalendarDays,
  BookOpenText,
  TrendingDown,
  ChevronDown,
  X,
  RefreshCw,
  Search,
} from "lucide-react";
import { CourseDateInput } from "./course-date-input";
import { courseDate, calendarLabel } from "@/lib/course-calendar";

type EventRow = {
  day: number;
  story: number;
  project: string;
  company: string;
  ministry: string;
  evidence: string;
  question: string;
  party?: string;
  statement?: string;
  reason?: string;
  profit_delta: number;
  pay_delta: number;

  note: string;
  hold: boolean;
  poll: string;
  revision: number;
  first: number;
  second: number;
};
const phases = ["Заявка", "Начало работ", "Обсуждение", "Итог"];
const number = new Intl.NumberFormat("ru", { signDisplay: "exceptZero" });
async function changeEvent(body: object) {
  const r = await fetch(
    "/api/events" + ("locale" in body ? "?locale=" + body.locale : ""),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  if (!r.ok) throw Error((await r.json()).error);
}
export function EventManager({
  group,
  initiallyOpen = false,
  busy,
  advance,
}: {
  group: EventGroup & { origin: string; personnel_version: number };
  initiallyOpen?: boolean;
  busy: boolean;
  advance: (day: number) => Promise<void>;
}) {
  const [panel, setPanel] = useState<"calendar" | "stories" | "crisis" | null>(
    initiallyOpen ? "crisis" : null,
  );
  const [picker, setPicker] = useState(false);
  const [custom, setCustom] = useState(false);
  const open = panel !== null;
  const current = group.news_day;
  const date = (n: number) => calendarLabel(courseDate(group.origin, n), "ru");
  const short = (n: number) =>
    courseDate(group.origin, n).split("-").reverse().join(".");
  const [selection, setSelection] = useState<{ from: number; to: number }>();
  const target = selection?.from === current ? selection.to : current + 1;
  const pauseControl = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (initiallyOpen) container.current?.scrollIntoView({ block: "start" });
  }, [initiallyOpen]);
  const [day, select] = useState(group.news_day);
  const [filter, search] = useState("");
  const [status, setStatus] = useState("");
  const [saving, save] = useState(false);
  const [dirty, edit] = useState(false);
  const { data, error, refetch, isFetching } = useQuery<{
    events: EventRow[];
    crisis?: { starts: number; ends: number };
    news_day: number;
    origin: string;
    last: number;
  }>({
    queryKey: ["teacher-events", group.id, group.news_day],
    enabled: true,
    queryFn: async () => {
      const r = await fetch("/api/events?group=" + group.id);
      if (!r.ok) throw Error("Не удалось загрузить события");
      return r.json();
    },
    refetchOnWindowFocus: false,
    refetchInterval:
      panel === "stories" && !dirty && !saving && day % 4 === 0 ? 20000 : false,
    retry: 1,
  });
  const rows = data?.events ?? [],
    item = rows[day - 1];
  const stop = rows.find((r) => r.hold && r.day >= group.news_day);
  const jump = (next: number) => {
    if (saving || next < 1 || next > rows.length) return;
    setPicker(false);
    if (next === day) return true;
    if (dirty && !window.confirm("Отменить несохранённые изменения?")) return;
    edit(false);
    setStatus("");
    select(next);
    return true;
  };
  async function configure(form: HTMLFormElement) {
    const f = new FormData(form);
    save(true);
    setStatus("");
    try {
      await changeEvent({
        action: "configure",
        group: group.id,
        day,
        revision: item.revision,
        note: f.get("note"),
        hold: f.has("hold"),
        poll: f.get("poll") ?? "off",
      });
      edit(false);
      await refetch();
      setStatus("Настройки сохранены");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Ошибка сохранения");
    } finally {
      save(false);
    }
  }
  async function startCrisis(command: object) {
    save(true);
    try {
      await changeEvent(command);
      await refetch();
    } finally {
      save(false);
    }
  }
  const matching = rows.filter(
    (r) =>
      r.day % 4 === 1 &&
      rows
        .slice(r.day - 1, r.day + 3)
        .some((x) =>
          [
            x.project,
            x.company,
            x.ministry,
            x.party,
            x.statement,
            x.evidence,
            x.note,
            x.story,
          ]
            .join(" ")
            .toLowerCase()
            .includes(filter.trim().toLowerCase()),
        ),
  );
  const paused = stop?.day === current;
  const limit = stop?.day ?? 180;
  const cards = [
    {
      id: "calendar",
      title: "Календарь",
      icon: CalendarDays,
      hint: paused
        ? "Снять паузу и продолжить курс"
        : group.closed || current === 180
          ? "Посмотреть даты курса"
          : "Открыть материалы раньше срока",
    },
    {
      id: "stories",
      title: "Сюжеты и опросы",
      icon: BookOpenText,
      hint: "Выбрать статью, добавить вопрос или голосование",
    },
    {
      id: "crisis",
      title: "Кризисы",
      icon: TrendingDown,
      hint: data?.crisis
        ? "Действует до " + short(data.crisis.ends - 1)
        : "Изменить вакансии, зарплаты и новости для всей группы",
    },
  ] as const;
  const confirmAdvance = async (n: number) => {
    if (busy || saving || dirty || group.closed || n <= current || n > limit)
      return;
    if (
      !window.confirm(
        "Открыть группе «" +
          group.name +
          "» материалы по " +
          date(n) +
          " включительно? Могут появиться задания по плану. Сроки сдачи не изменятся. Вернуть прежнюю дату нельзя.",
      )
    )
      return;
    setStatus("");
    await advance(n);
  };
  const goToStop = () => {
    if (stop && jump(stop.day)) {
      setPanel("stories");
      requestAnimationFrame(() => {
        pauseControl.current?.focus({ preventScroll: true });
        pauseControl.current?.scrollIntoView({ block: "center" });
      });
    }
  };
  return (
    <div ref={container} className="scroll-mt-20 space-y-3 border-t pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Дата курса · {date(current)}</h3>
        <span className="text-sm text-muted-foreground">
          {paused ? "На паузе · " : ""}День {current} из 180
        </span>
      </div>
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
        {cards.map(({ id, title, icon: Icon, hint }) => (
          <button
            type="button"
            key={id}
            disabled={busy || saving}
            aria-expanded={panel === id}
            onClick={() => {
              if (panel !== id && window.innerWidth < 768) {
                requestAnimationFrame(() =>
                  container.current?.scrollIntoView({ block: "start" }),
                );
              }
              setPanel(panel === id ? null : id);
              setPicker(false);
            }}
            className="group grid content-start gap-2 rounded-xl border bg-background/40 p-4 text-left transition-colors hover:bg-muted/60 aria-expanded:bg-teal-500/5 aria-expanded:border-teal-600"
          >
            <span className="flex items-center gap-2 font-semibold">
              <Icon className="size-5 text-teal-700 dark:text-teal-300" />
              {title}
              <ChevronDown className="ml-auto size-4 text-muted-foreground group-aria-expanded:rotate-180" />
            </span>
            <span className="text-sm leading-5 text-muted-foreground">
              {hint}
            </span>
          </button>
        ))}
      </div>
      {(open || dirty || custom) && (
        <section
          hidden={!open}
          className="min-w-0 rounded-xl border bg-background/30"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
            <h3 className="font-semibold min-w-0 [overflow-wrap:anywhere]">
              {panel === "calendar"
                ? "Календарь группы"
                : panel === "stories"
                  ? "Предпросмотр сюжета"
                  : "Кризисы · вся группа «" + group.name + "»"}
            </h3>
            <div className="flex gap-1">
              <Button
                disabled={saving || isFetching || dirty}
                size="sm"
                variant="ghost"
                aria-label="Обновить события"
                title="Обновить события"
                onClick={() => void refetch()}
              >
                <RefreshCw className={isFetching ? "animate-spin" : ""} />
              </Button>
              <Button
                disabled={saving}
                size="sm"
                variant="ghost"
                aria-label="Свернуть"
                onClick={() => setPanel(null)}
              >
                <X />
              </Button>
            </div>
          </header>
          {error ? (
            <p role="alert" className="p-4">
              {error.message}
            </p>
          ) : !item || !data ? (
            <p role="status" className="p-4">
              Загрузка…
            </p>
          ) : data.news_day !== current ? (
            <p className="p-4">
              День группы изменился. Нажмите «Обновить группы».
            </p>
          ) : (
            <>
              {panel !== "stories" && dirty && (
                <button
                  type="button"
                  onClick={() => setPanel("stories")}
                  className="text-left p-4 text-sm text-amber-700 dark:text-amber-300"
                >
                  В сюжете есть несохранённые изменения. Вернуться к статье →
                </button>
              )}
              {panel === "calendar" && (
                <div className="p-4 space-y-4 text-sm">
                  {group.closed || current === 180 ? (
                    <p>
                      {group.closed
                        ? "Семестр завершён."
                        : "Студентам доступны все 180 дней курса."}
                    </p>
                  ) : (
                    <>
                      {stop && (
                        <div className="flex items-center flex-wrap gap-3">
                          <span>
                            {paused
                              ? "Календарь остановлен."
                              : "После " +
                                date(stop.day) +
                                " календарь остановится."}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={goToStop}
                          >
                            Перейти к настройке паузы
                          </Button>
                        </div>
                      )}
                      {!paused && (
                        <>
                          <p>
                            Студенты увидят все публикации до выбранной даты
                            включительно. Задания по плану могут открыться
                            раньше. Сроки сдачи останутся прежними.
                          </p>
                          <div className="flex flex-wrap items-end gap-3">
                            <label className="grid gap-1.5 font-medium">
                              Открыть материалы по
                              <CourseDateInput
                                className="h-10 min-w-0 rounded-md border bg-background px-3"
                                origin={group.origin}
                                day={target}
                                min={current + 1}
                                max={limit}
                                onDay={(to) =>
                                  setSelection({ from: current, to })
                                }
                              />
                            </label>
                            <Button
                              className="h-10"
                              disabled={
                                busy ||
                                dirty ||
                                target <= current ||
                                target > limit
                              }
                              onClick={() => void confirmAdvance(target)}
                            >
                              Открыть группе
                            </Button>
                          </div>
                          <p className="text-muted-foreground">
                            {target > current && target <= limit
                              ? "Дата курса изменится для всех студентов. Вернуть её назад нельзя."
                              : "Выберите дату с " +
                                short(current + 1) +
                                " по " +
                                short(limit) +
                                "."}
                          </p>
                        </>
                      )}
                    </>
                  )}
                  <p className="text-muted-foreground border-t pt-3">
                    {group.personnel_version
                      ? "Состав правительства меняется по календарю курса."
                      : "Состав правительства остаётся постоянным."}
                  </p>
                </div>
              )}
              <div hidden={panel !== "crisis"}>
                {panel === "crisis" && !group.closed && (
                  <div className="flex flex-wrap gap-2 px-4 pt-4">
                    <Button
                      size="sm"
                      variant={!custom ? "default" : "outline"}
                      aria-pressed={!custom}
                      onClick={() => setCustom(false)}
                    >
                      Готовый кризис
                    </Button>
                    <Button
                      size="sm"
                      variant={custom ? "default" : "outline"}
                      aria-pressed={custom}
                      onClick={() => setCustom(true)}
                    >
                      Свои сценарии
                    </Button>
                  </div>
                )}
                {panel === "crisis" && !custom && (
                  <CrisisPanel
                    key={current}
                    lastDay={data.last}
                    group={{ ...group, createdOrigin: data.origin }}
                    current={data.crisis}
                    disabled={busy || saving || isFetching || dirty}
                    start={startCrisis}
                  />
                )}
                {!group.closed && custom && (
                  <ScenarioPanel
                    key={group.id + current}
                    remaining={data.crisis ? 0 : data.last - current + 1}
                    group={group}
                    disabled={busy || saving || dirty}
                  />
                )}
              </div>
              <div
                hidden={panel !== "stories"}
                className="min-w-0 p-4 space-y-4"
              >
                <p className="text-sm text-muted-foreground">
                  Выбор даты и сюжета виден только вам. У студентов дата курса
                  не изменится.
                </p>
                <div className="flex flex-wrap gap-2 items-center">
                  <Button
                    variant="outline"
                    aria-expanded={picker}
                    onClick={() => setPicker(!picker)}
                    disabled={saving}
                  >
                    <Search />
                    Выбрать сюжет
                  </Button>
                  <CourseDateInput
                    aria-label="Дата предпросмотра"
                    origin={group.origin}
                    day={day}
                    onDay={jump}
                    disabled={saving}
                    className="min-w-0 rounded-md border h-9 bg-background px-3 text-sm"
                  />
                  {day !== current && (
                    <Button
                      variant="ghost"
                      disabled={saving}
                      onClick={() => jump(current)}
                    >
                      К дате группы
                    </Button>
                  )}
                </div>
                {picker && (
                  <div className="rounded-xl border bg-card p-3 space-y-2">
                    <input
                      type="search"
                      autoFocus
                      aria-label="Поиск сюжетов"
                      placeholder="Название, компания или партия"
                      value={filter}
                      onChange={(e) => search(e.target.value)}
                      className="w-full rounded-md border bg-background px-3 h-10 text-sm"
                    />
                    <div className="grid max-h-72 overflow-y-auto gap-2 grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))]">
                      {!matching.length && (
                        <p className="p-2 text-sm">Совпадений нет</p>
                      )}
                      {matching.map((r) => (
                        <button
                          key={r.day}
                          disabled={saving}
                          aria-pressed={item.story === r.story}
                          onClick={() => jump(r.day)}
                          className="text-left p-3 rounded-lg border hover:bg-muted aria-pressed:border-teal-600 aria-pressed:bg-teal-500/5"
                        >
                          <span className="block text-xs text-muted-foreground">
                            {short(r.day)} · {r.company}
                            {rows[r.day + 2]?.poll === "open" ? " · Опрос" : ""}
                          </span>
                          <span className="text-sm font-medium">
                            {r.project}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <div className="text-xs text-muted-foreground">
                    {item.company} · {item.ministry}
                  </div>
                  <h3 className="font-semibold text-xl">{item.project}</h3>
                </div>
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
                  {rows
                    .slice(item.story * 4 - 4, item.story * 4)
                    .map((r, i) => (
                      <button
                        key={r.day}
                        disabled={saving}
                        className="rounded-md border p-2 text-left text-xs [overflow-wrap:anywhere] aria-pressed:ring-2 aria-pressed:ring-teal-600"
                        onClick={() => jump(r.day)}
                        aria-pressed={r.day === day}
                      >
                        <b>{phases[i]}</b>
                        <span className="block mt-1">{short(r.day)}</span>
                        <span className="block mt-1 text-muted-foreground">
                          {r.hold
                            ? "Остановка"
                            : r.day <= group.news_day
                              ? "Открыто"
                              : "Скрыто"}
                        </span>
                      </button>
                    ))}
                </div>
                {stop && stop.day < day && (
                  <Button onClick={goToStop} variant="outline" size="sm">
                    Пауза после {short(stop.day)} · Изменить
                  </Button>
                )}
                <p>{item.evidence}</p>
                <p className="border-l-2 pl-3 border-teal-600">
                  {item.question}
                </p>
                {item.reason && (
                  <div className="rounded-md p-3 bg-muted text-sm">
                    <b>{item.reason}</b>
                    <p>
                      Прибыль и баланс {number.format(item.profit_delta)} KAT ·
                      Средняя зарплата {number.format(item.pay_delta)} KAT
                    </p>
                  </div>
                )}
                {rows.slice(item.story * 4 - 2, day).map((r, i) => (
                  <div key={r.day} className="text-sm">
                    <b>{r.party}</b> · {r.statement}
                    {item.poll !== "off" && (
                      <strong className="block">
                        Голосов {i === 0 ? item.first : item.second}
                      </strong>
                    )}
                  </div>
                ))}
                <form
                  key={day + "-" + item.revision}
                  onChange={() => {
                    edit(true);
                    setStatus("");
                  }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void configure(e.currentTarget);
                  }}
                  className="border-t pt-4"
                >
                  <fieldset
                    disabled={group.closed || saving || busy}
                    className="space-y-3"
                  >
                    <label className="block text-sm font-medium">
                      Комментарий к статье для группы
                      <textarea
                        name="note"
                        maxLength={1200}
                        rows={2}
                        defaultValue={item.note}
                        className="block w-full rounded-md bg-background border p-2 mt-1 font-normal"
                        placeholder="Вопрос для обсуждения или подсказка"
                      />
                    </label>
                    {day >= group.news_day && day < 180 && (
                      <label className="flex items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="mt-1"
                          ref={pauseControl}
                          name="hold"
                          defaultChecked={item.hold}
                        />
                        Поставить календарь на паузу после {short(day)}. Чтобы
                        продолжить, снимите отметку и сохраните.
                      </label>
                    )}
                    {day % 4 === 0 && (
                      <div className="space-y-1">
                        <label className="flex flex-wrap gap-2 items-center text-sm">
                          Голосование по позициям партий
                          <select
                            name="poll"
                            className="max-w-full rounded-md border px-2 py-1.5 min-h-10 bg-background"
                            defaultValue={item.poll}
                          >
                            {item.poll === "off" && (
                              <option value="off">Не проводить</option>
                            )}
                            <option value="open">
                              {day > group.news_day
                                ? "Открыть при публикации"
                                : "Открыть"}
                            </option>
                            {item.poll !== "off" && (
                              <option value="closed">
                                Завершить и показать итоги
                              </option>
                            )}
                          </select>
                        </label>
                        <p className="text-xs text-muted-foreground">
                          Повторное открытие сохраняет голоса. Результат
                          обсуждения не меняет экономику.
                        </p>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                      <Button size="sm" type="submit" disabled={!dirty}>
                        Сохранить для группы
                      </Button>
                      {day > group.news_day && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={dirty || (!!stop && stop.day < day)}
                          onClick={() => void confirmAdvance(day)}
                        >
                          Открыть группе по {short(day)}
                        </Button>
                      )}
                    </div>
                  </fieldset>
                </form>
                {status && (
                  <p role="status" className="text-sm">
                    {status}
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
