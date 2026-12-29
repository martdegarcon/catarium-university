"use client";
import { ministryLabel } from "@/lib/registry-label";
import { useUiText } from "@/hooks/use-ui-text";

import { useDictionary } from "@/hooks/use-dictionary";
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
  const ui = useUiText();
  const phases = [
    ui("Заявка", "Application", "申请"),
    ui("Начало работ", "Work starts", "开工"),
    ui("Обсуждение", "Discussion", "讨论"),
    ui("Итог", "Outcome", "结果"),
  ];

  const { locale } = useDictionary();
  const number = new Intl.NumberFormat(locale, { signDisplay: "exceptZero" });
  const [panel, setPanel] = useState<"calendar" | "stories" | "crisis" | null>(
    initiallyOpen ? "crisis" : null,
  );
  const [picker, setPicker] = useState(false);
  const [custom, setCustom] = useState(false);
  const open = panel !== null;
  const current = group.news_day;
  const date = (n: number) =>
    calendarLabel(courseDate(group.origin, n), locale);
  const short = (n: number) =>
    new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale, {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(courseDate(group.origin, n)));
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
    queryKey: ["teacher-events", group.id, group.news_day, locale],
    enabled: true,
    queryFn: async () => {
      const r = await fetch(
        "/api/events?group=" + group.id + "&locale=" + locale,
      );
      if (!r.ok)
        throw Error(
          ui(
            "Не удалось загрузить события",
            "Could not load events",
            "无法加载事件",
          ),
        );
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
    if (
      dirty &&
      !window.confirm(
        ui(
          "Отменить несохранённые изменения?",
          "Discard unsaved changes?",
          "放弃尚未保存的更改吗？",
        ),
      )
    )
      return;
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
      setStatus(ui("Настройки сохранены", "Settings saved", "已保存设置"));
    } catch (e) {
      setStatus(
        e instanceof Error
          ? e.message
          : ui("Ошибка сохранения", "Could not save changes", "保存失败"),
      );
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
            ministryLabel(x.ministry, locale),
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
      title: ui("Календарь", "Calendar", "日历"),
      icon: CalendarDays,
      hint: paused
        ? ui("Снять паузу и продолжить курс", "Resume the course", "继续课程")
        : group.closed || current === 180
          ? ui("Посмотреть даты курса", "View course dates", "查看课程日期")
          : ui(
              "Открыть материалы раньше срока",
              "Release materials early",
              "提前开放资料",
            ),
    },
    {
      id: "stories",
      title: ui("Сюжеты и опросы", "Stories and polls", "专题与投票"),
      icon: BookOpenText,
      hint: ui(
        "Выбрать статью, добавить вопрос или голосование",
        "Choose an article and add a question or poll",
        "选择文章并添加问题或投票",
      ),
    },
    {
      id: "crisis",
      title: ui("Кризисы", "Crises", "危机"),
      icon: TrendingDown,
      hint: data?.crisis
        ? ui("Действует до ", "Active through ", "生效至 ") +
          short(data.crisis.ends - 1)
        : ui(
            "Изменить вакансии, зарплаты и новости для всей группы",
            "Change jobs, pay and news for the whole group",
            "调整全组的职位、薪资和新闻",
          ),
    },
  ] as const;
  const confirmAdvance = async (n: number) => {
    if (busy || saving || dirty || group.closed || n <= current || n > limit)
      return;
    if (
      !window.confirm(
        ui("Открыть группе «", "Give “", "向「") +
          group.name +
          ui(
            "» материалы по ",
            "” access to materials through ",
            "」开放资料至 ",
          ) +
          date(n) +
          ui(
            " включительно? Могут появиться задания по плану. Сроки сдачи не изменятся. Вернуть прежнюю дату нельзя.",
            " inclusive? Scheduled assignments may open early. Deadlines will stay the same. This cannot be undone.",
            " （含当天）吗？计划中的作业可能会提前开放。截止日期不变。此操作不可撤销。",
          ),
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
        <h3 className="font-semibold">
          {ui("Дата курса ·", "Course date ·", "课程日期 ·")} {date(current)}
        </h3>
        <span className="text-sm text-muted-foreground">
          {paused ? ui("На паузе · ", "Paused · ", "已暂停 · ") : ""}
          {ui("День", "Day", "课程日")} {current}{" "}
          {ui("из 180", "of 180", "/ 180")}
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
                ? ui("Календарь группы", "Group calendar", "小组日历")
                : panel === "stories"
                  ? ui("Предпросмотр сюжета", "Story preview", "专题预览")
                  : ui(
                      "Кризисы · вся группа «",
                      "Crises · entire group «",
                      "危机 · 整组 «",
                    ) +
                    group.name +
                    "»"}
            </h3>
            <div className="flex gap-1">
              <Button
                disabled={saving || isFetching || dirty}
                size="sm"
                variant="ghost"
                aria-label={ui(
                  "Обновить события",
                  "Refresh events",
                  "刷新事件",
                )}
                title={ui("Обновить события", "Refresh events", "刷新事件")}
                onClick={() => void refetch()}
              >
                <RefreshCw className={isFetching ? "animate-spin" : ""} />
              </Button>
              <Button
                disabled={saving}
                size="sm"
                variant="ghost"
                aria-label={ui("Свернуть", "Close", "关闭")}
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
              {ui("Загрузка…", "Loading…", "正在加载…")}
            </p>
          ) : data.news_day !== current ? (
            <p className="p-4">
              {ui(
                "День группы изменился. Нажмите «Обновить группы».",
                "The group date has changed. Click “Refresh groups”.",
                "小组日期已变更，请点击“刷新小组”。",
              )}
            </p>
          ) : (
            <>
              {panel !== "stories" && dirty && (
                <button
                  type="button"
                  onClick={() => setPanel("stories")}
                  className="text-left p-4 text-sm text-amber-700 dark:text-amber-300"
                >
                  {ui(
                    "В сюжете есть несохранённые изменения. Вернуться к статье →",
                    "Unsaved edits. Return to the article →",
                    "有未保存的更改，返回文章 →",
                  )}
                </button>
              )}
              {panel === "calendar" && (
                <div className="p-4 space-y-4 text-sm">
                  {group.closed || current === 180 ? (
                    <p>
                      {group.closed
                        ? ui(
                            "Семестр завершён.",
                            "The semester has ended.",
                            "学期已结束。",
                          )
                        : ui(
                            "Студентам доступны все 180 дней курса.",
                            "Students can access all 180 days of the course.",
                            "学生可查看全部 180 天的课程内容。",
                          )}
                    </p>
                  ) : (
                    <>
                      {stop && (
                        <div className="flex items-center flex-wrap gap-3">
                          <span>
                            {paused
                              ? ui(
                                  "Календарь остановлен.",
                                  "The calendar is paused.",
                                  "日历已暂停。",
                                )
                              : ui("После ", "After ", "在 ") +
                                date(stop.day) +
                                ui(
                                  " календарь остановится.",
                                  " the calendar will pause.",
                                  " 之后暂停日历。",
                                )}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={goToStop}
                          >
                            {ui(
                              "Перейти к настройке паузы",
                              "Set up a pause",
                              "设置暂停",
                            )}
                          </Button>
                        </div>
                      )}
                      {!paused && (
                        <>
                          <p>
                            {ui(
                              "Студенты увидят все публикации до выбранной даты включительно. Задания по плану могут открыться раньше. Сроки сдачи останутся прежними.",
                              "Students will see all publications through the selected date. Assignments may open early. Deadlines stay the same.",
                              "学生将看到截至所选日期（含当天）的所有文章。作业可能会提前开放，截止日期不变。",
                            )}
                          </p>
                          <div className="flex flex-wrap items-end gap-3">
                            <label className="grid gap-1.5 font-medium">
                              {ui(
                                "Открыть материалы по",
                                "Release materials through",
                                "开放资料至",
                              )}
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
                              {ui(
                                "Открыть группе",
                                "Release to group",
                                "向小组开放",
                              )}
                            </Button>
                          </div>
                          <p className="text-muted-foreground">
                            {target > current && target <= limit
                              ? ui(
                                  "Дата курса изменится для всех студентов. Вернуть её назад нельзя.",
                                  "This moves the course forward for everyone. You cannot move it back.",
                                  "全组的课程日期都会提前。此操作不可撤销。",
                                )
                              : ui(
                                  "Выберите дату с ",
                                  "Choose a date from ",
                                  "选择日期范围 ",
                                ) +
                                short(current + 1) +
                                ui(" по ", " to ", " 至 ") +
                                short(limit) +
                                "."}
                          </p>
                        </>
                      )}
                    </>
                  )}
                  <p className="text-muted-foreground border-t pt-3">
                    {group.personnel_version
                      ? ui(
                          "Состав правительства меняется по календарю курса.",
                          "Government appointments follow the course calendar.",
                          "政府人员变动遵循课程日历。",
                        )
                      : ui(
                          "Состав правительства остаётся постоянным.",
                          "The government stays the same throughout the course.",
                          "课程期间政府成员保持不变。",
                        )}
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
                      {ui("Готовый кризис", "Built-in crisis", "预设危机")}
                    </Button>
                    <Button
                      size="sm"
                      variant={custom ? "default" : "outline"}
                      aria-pressed={custom}
                      onClick={() => setCustom(true)}
                    >
                      {ui("Свои сценарии", "Custom scenarios", "自定义情景")}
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
                  {ui(
                    "Выбор даты и сюжета виден только вам. У студентов дата курса не изменится.",
                    "Only you see this preview. It does not change the course date for students.",
                    "此预览仅对您可见，不会改变学生的课程日期。",
                  )}
                </p>
                <div className="flex flex-wrap gap-2 items-center">
                  <Button
                    variant="outline"
                    aria-expanded={picker}
                    onClick={() => setPicker(!picker)}
                    disabled={saving}
                  >
                    <Search />
                    {ui("Выбрать сюжет", "Choose a story", "选择专题")}
                  </Button>
                  <CourseDateInput
                    aria-label={ui(
                      "Дата предпросмотра",
                      "Preview date",
                      "预览日期",
                    )}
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
                      {ui("К дате группы", "Go to group date", "返回小组日期")}
                    </Button>
                  )}
                </div>
                {picker && (
                  <div className="rounded-xl border bg-card p-3 space-y-2">
                    <input
                      type="search"
                      autoFocus
                      aria-label={ui(
                        "Поиск сюжетов",
                        "Search stories",
                        "搜索专题",
                      )}
                      placeholder={ui(
                        "Название, компания или партия",
                        "Title, company or party",
                        "标题、公司或政党",
                      )}
                      value={filter}
                      onChange={(e) => search(e.target.value)}
                      className="w-full rounded-md border bg-background px-3 h-10 text-sm"
                    />
                    <div className="grid max-h-72 overflow-y-auto gap-2 grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))]">
                      {!matching.length && (
                        <p className="p-2 text-sm">
                          {ui("Совпадений нет", "No matches", "无匹配结果")}
                        </p>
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
                            {rows[r.day + 2]?.poll === "open"
                              ? ui(" · Опрос", " · Poll", " · 投票")
                              : ""}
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
                    {item.company} · {ministryLabel(item.ministry, locale)}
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
                            ? ui("Остановка", "Pause", "暂停")
                            : r.day <= group.news_day
                              ? ui("Открыто", "Released", "已开放")
                              : ui("Скрыто", "Hidden", "已隐藏")}
                        </span>
                      </button>
                    ))}
                </div>
                {stop && stop.day < day && (
                  <Button onClick={goToStop} variant="outline" size="sm">
                    {ui("Пауза после", "Pause after", "暂停日期")}{" "}
                    {short(stop.day)} {ui("· Изменить", "· Edit", "· 编辑")}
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
                      {ui(
                        "Прибыль и баланс",
                        "Profit and balance",
                        "利润与余额",
                      )}{" "}
                      {number.format(item.profit_delta)}{" "}
                      {ui(
                        "KAT · Средняя зарплата",
                        "KAT · Average pay",
                        "KAT · 平均薪资",
                      )}{" "}
                      {number.format(item.pay_delta)} KAT
                    </p>
                  </div>
                )}
                {rows.slice(item.story * 4 - 2, day).map((r, i) => (
                  <div key={r.day} className="text-sm">
                    <b>{r.party}</b> · {r.statement}
                    {item.poll !== "off" && (
                      <strong className="block">
                        {ui("Голосов", "Votes", "票数")}{" "}
                        {i === 0 ? item.first : item.second}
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
                      {ui(
                        "Комментарий к статье для группы",
                        "Article comment for the group",
                        "给小组的文章评论",
                      )}
                      <textarea
                        name="note"
                        maxLength={1200}
                        rows={2}
                        defaultValue={item.note}
                        className="block w-full rounded-md bg-background border p-2 mt-1 font-normal"
                        placeholder={ui(
                          "Вопрос для обсуждения или подсказка",
                          "Discussion question or hint",
                          "讨论问题或提示",
                        )}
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
                        {ui(
                          "Поставить календарь на паузу после",
                          "Pause the calendar after",
                          "在此日期后暂停日历",
                        )}{" "}
                        {short(day)}
                        {ui(
                          ". Чтобы продолжить, снимите отметку и сохраните.",
                          ". To resume, clear this checkbox and save.",
                          "。取消勾选并保存即可继续。",
                        )}
                      </label>
                    )}
                    {day % 4 === 0 && (
                      <div className="space-y-1">
                        <label className="flex flex-wrap gap-2 items-center text-sm">
                          {ui(
                            "Голосование по позициям партий",
                            "Poll on party positions",
                            "对政党立场投票",
                          )}
                          <select
                            name="poll"
                            className="max-w-full rounded-md border px-2 py-1.5 min-h-10 bg-background"
                            defaultValue={item.poll}
                          >
                            {item.poll === "off" && (
                              <option value="off">
                                {ui("Не проводить", "No poll", "不投票")}
                              </option>
                            )}
                            <option value="open">
                              {day > group.news_day
                                ? ui(
                                    "Открыть при публикации",
                                    "Open on publication",
                                    "发布时开始投票",
                                  )
                                : ui("Открыть", "Open", "开始投票")}
                            </option>
                            {item.poll !== "off" && (
                              <option value="closed">
                                {ui(
                                  "Завершить и показать итоги",
                                  "End and show results",
                                  "结束并公布结果",
                                )}
                              </option>
                            )}
                          </select>
                        </label>
                        <p className="text-xs text-muted-foreground">
                          {ui(
                            "Повторное открытие сохраняет голоса. Результат обсуждения не меняет экономику.",
                            "Reopening keeps existing votes. The discussion does not affect the economy.",
                            "重开投票将保留已有选票。讨论结果不会影响经济数据。",
                          )}
                        </p>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                      <Button size="sm" type="submit" disabled={!dirty}>
                        {ui(
                          "Сохранить для группы",
                          "Save for the group",
                          "保存小组设置",
                        )}
                      </Button>
                      {day > group.news_day && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={dirty || (!!stop && stop.day < day)}
                          onClick={() => void confirmAdvance(day)}
                        >
                          {ui("Открыть группе по", "Release through", "开放至")}{" "}
                          {short(day)}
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
