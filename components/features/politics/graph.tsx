"use client";
import { localizedRegistry } from "@/lib/registry-label";
import { CourseDate } from "@/components/features/course-date";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  connections,
  kinds,
  type GraphData,
  type PersonNode,
} from "@/lib/political-graph";
import type { Locale } from "@/app/[lang]/dictionaries";

const copy = {
  ru: {
    title: "Граф связей",
    first: "В центре графа",
    second: "Сравнить с",
    pick: "Имя или фамилия",
    all: "Все",
    party: "Партия",
    ministry: "Министерство",
    university: "Вуз",
    meeting: "Встреча",
    written: "Переписка",
    date: "Учебный день",
    from: "С",
    to: "По",
    reset: "Сбросить фильтры",
    note: "Период ограничивает встречи и переписку по дню ответа. Общий вуз или место работы сами по себе не подтверждают знакомство.",
    none: "По выбранным условиям связей нет.",
    missing: "Человек не найден или выбран дважды.",
    back: "Всё окружение",
    swap: "Поменять местами",
    next: "Следующие связи",
    prev: "Предыдущие связи",
    org: "Общие организации",
    events: "Хронология",
    source: "Протокол",
    author: "Инициатор",
    reply: "Ответ",
    news: "Публикация",
    tip: "Выберите человека на схеме для сравнения.",
    error: "Не удалось загрузить связи",
    loading: "Загрузка графа…",
    invalid: "Начальный день должен быть не позже конечного.",
    unknown: "Нет совпадений",
    of: "из",
  },
  en: {
    title: "Connections",
    first: "Focus person",
    second: "Compare with",
    pick: "First or last name",
    all: "All",
    party: "Party",
    ministry: "Ministry",
    university: "University",
    meeting: "Meeting",
    written: "Written exchange",
    date: "Study day",
    from: "From",
    to: "Through",
    reset: "Clear filters",
    note: "Dates apply to the reply day of meetings and written exchanges. Shared affiliations alone do not establish acquaintance.",
    none: "No connections match these filters.",
    missing: "Unknown or duplicate person.",
    back: "All contacts",
    swap: "Swap people",
    next: "Next contacts",
    prev: "Previous contacts",
    org: "Shared affiliations",
    events: "Timeline",
    source: "Record",
    author: "Sponsor",
    reply: "Reply",
    news: "Article",
    tip: "Select a person in the diagram to compare.",
    error: "Connections unavailable",
    loading: "Loading…",
    invalid: "Start day must not exceed end day.",
    unknown: "No matches",
    of: "of",
  },
  zh: {
    title: "关系图",
    first: "中心人物",
    second: "比较对象",
    pick: "姓名",
    all: "全部",
    party: "政党",
    ministry: "部门",
    university: "大学",
    meeting: "会面",
    written: "书面交流",
    date: "教学日",
    from: "起始日",
    to: "截止日",
    reset: "重置筛选",
    note: "日期仅按回复日筛选会面和书面交流。相同单位不能证明相识。",
    none: "未找到符合条件的关系。",
    missing: "人物不存在或重复。",
    back: "全部关系",
    swap: "交换人物",
    next: "下一页",
    prev: "上一页",
    org: "共同机构",
    events: "时间线",
    source: "记录",
    author: "发起人",
    reply: "回应",
    news: "报道",
    tip: "选择图中人物进行比较。",
    error: "加载失败",
    loading: "加载中…",
    invalid: "起始日不得晚于截止日。",
    unknown: "未找到匹配项",
    of: "共",
  },
};
type Labels = typeof copy.ru;
const colors = {
  meeting: "#0d9488",
  written: "#ca7513",
  party: "#6366d7",
  ministry: "#217ab7",
  university: "#a44b9e",
};
function Finder({
  people,
  label,
  value,
  choose,
  t,
}: {
  people: PersonNode[];
  label: string;
  value?: PersonNode;
  choose: (id: string) => void;
  t: Labels;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const options = people.filter((p) =>
    p.name.toLowerCase().includes((query ?? "").trim().toLowerCase()),
  );
  return (
    <div
      className="relative min-w-0"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setQuery(null);
      }}
    >
      <label className="text-sm font-medium">
        {label}
        <span className="mt-1 flex items-center gap-2 border rounded-lg bg-background px-3">
          <Search size={16} className="shrink-0 text-muted-foreground" />
          <input
            type="search"
            className="w-full min-w-0 h-10 bg-transparent text-sm"
            placeholder={value?.name ?? t.pick}
            value={query ?? value?.name ?? ""}
            onFocus={() => setQuery("")}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setQuery(null);
                e.currentTarget.blur();
              }
              if (e.key === "Enter" && options[0]) {
                choose(options[0].uuid);
                setQuery(null);
                e.currentTarget.blur();
              }
            }}
          />
        </span>
      </label>
      {query !== null && (
        <div className="absolute top-full z-20 w-full max-h-64 overflow-auto rounded-lg border bg-popover text-popover-foreground p-1 shadow-lg">
          {!options.length && <p className="p-2 text-sm">{t.unknown}</p>}
          {options.map((p) => (
            <button
              type="button"
              key={p.uuid}
              className="block w-full text-left rounded-md p-2 text-sm hover:bg-muted focus:bg-muted"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setQuery(null);
                choose(p.uuid);
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function Face({ p }: { p: PersonNode }) {
  return p.avatar ? (
    <Image
      unoptimized
      src={p.avatar}
      width={40}
      height={40}
      alt=""
      className="rounded-full size-10 object-cover shrink-0"
    />
  ) : null;
}
function Dot({ kind }: { kind: keyof typeof colors }) {
  return (
    <span
      className="inline-block size-2 rounded-full shrink-0"
      style={{ backgroundColor: colors[kind] }}
    />
  );
}
export function PoliticalGraph({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const { data, error } = useQuery<GraphData>({
    queryKey: ["political-graph", locale],
    select: (data) => localizedRegistry(data, locale),
    queryFn: async () => {
      const res = await fetch("/api/consequences?scope=graph&locale=" + locale);
      if (!res.ok) throw Error("Graph unavailable");
      return res.json();
    },
    refetchInterval: 30000,
    retry: 1,
  });
  if (error) return <p role="alert">{t.error}</p>;
  if (!data) return <p role="status">{t.loading}</p>;
  return <Graph data={data} t={t} locale={locale} />;
}
function Graph({
  data,
  t,
  locale,
}: {
  data: GraphData;
  t: Labels;
  locale: Locale;
}) {
  const params = useSearchParams();
  const path = "/" + locale + "/politics";
  const focus =
    params.get("person") ??
    data.records.at(-1)?.motion.person?.uuid ??
    data.people[0]?.uuid;
  const first = data.people.find((p) => p.uuid === focus);
  const second = data.people.find((p) => p.uuid === params.get("with"));
  function change(fields: Record<string, string>, replace = false) {
    const updated = new URLSearchParams(params);
    updated.delete("page");
    if (first) updated.set("person", first.uuid);
    for (const [k, v] of Object.entries(fields)) {
      if (v) updated.set(k, v);
      else updated.delete(k);
    }
    window.history[replace ? "replaceState" : "pushState"](
      null,
      "",
      "?" + updated.toString(),
    );
  }
  if (!first || (params.has("with") && (!second || second === first)))
    return (
      <p>
        {t.missing}{" "}
        <Link className="underline" href={path + "?tab=graph"}>
          {t.back}
        </Link>
      </p>
    );
  const filter = kinds.find((k) => k === params.get("type")) ?? "all";
  const integer = (key: string, def: number) => {
    const n = Number(params.get(key));
    return Number.isInteger(n) && n >= 1
      ? Math.min(n, key === "page" ? data.people.length : data.day)
      : def;
  };
  const from = integer("from", 1),
    to = integer("to", data.day);
  const links = connections(data, first, filter, from, to);
  const pair = links.find((l) => l.person === second);
  const pageSize = 6;
  const page = Math.min(
    integer("page", 1),
    Math.max(1, Math.ceil(links.length / pageSize)),
  );
  const offset = (page - 1) * pageSize;
  const shown = links.slice(offset, offset + pageSize);
  const personLink = (p: PersonNode) => (
    <Link
      href={path + "/persons/" + p.uuid}
      className="flex flex-col items-center justify-center gap-2 rounded-xl border bg-card text-center text-sm font-semibold p-3 shadow-sm hover:underline"
    >
      <Face p={p} />
      {p.name}
    </Link>
  );
  const entries = second ? (pair ? [pair] : []) : links;
  const events = entries.flatMap((l) => l.events).sort((a, b) => a.day - b.day);
  const relevant = (l: (typeof links)[number]) =>
    Array.from(new Set([...l.events, ...l.shared].map((e) => e.kind)));
  const top = (i: number) =>
    shown.length <= 2
      ? 50
      : shown.length <= 4
        ? 24 + Math.floor(i / 2) * 52
        : 17 + Math.floor(i / 2) * 33;
  const dates = (key: "from" | "to", value: number) => (
    <label className="text-sm flex gap-2 items-center">
      {t[key]}
      <select
        className="rounded-md bg-background border p-1 tabular-nums"
        value={value}
        onChange={(e) => change({ [key]: e.target.value }, true)}
      >
        {Array.from({ length: data.day }, (_, i) => (
          <option key={i} value={i + 1}>
            <CourseDate day={i + 1} lang={locale} />
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <section className="space-y-4" aria-label={t.title}>
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">{t.title}</h2>
        <span className="text-sm text-muted-foreground">
          <CourseDate lang={locale} prefix={t.date} day={data.day} />
        </span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
        <Finder
          key={"a" + first.uuid}
          people={data.people.filter((p) => p !== second)}
          label={t.first}
          value={first}
          choose={(person) => change({ person })}
          t={t}
        />
        <Button
          variant="outline"
          size="icon"
          disabled={!second}
          aria-label={t.swap}
          onClick={() =>
            second && change({ person: second.uuid, with: first.uuid })
          }
        >
          <ArrowLeftRight />
        </Button>
        <Finder
          key={"b" + second?.uuid}
          people={data.people.filter((p) => p !== first)}
          label={t.second}
          value={second}
          choose={(id) => change({ with: id })}
          t={t}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {kinds.map((k) => (
          <Button
            key={k}
            size="sm"
            aria-pressed={filter === k}
            variant={filter === k ? "default" : "outline"}
            onClick={() => change({ type: k === "all" ? "" : k }, true)}
          >
            {k !== "all" && <Dot kind={k} />}
            {t[k]}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        {dates("from", from)}
        {dates("to", to)}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => change({ type: "", from: "", to: "" }, true)}
        >
          {t.reset}
        </Button>
        {second && (
          <Button
            className="ml-auto"
            size="sm"
            variant="outline"
            onClick={() => change({ with: "" })}
          >
            {t.back}
          </Button>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{t.note}</p>
      {from > to ? (
        <p role="alert">{t.invalid}</p>
      ) : !entries.length ? (
        <p role="status" className="rounded-xl border p-6">
          {t.none}
        </p>
      ) : (
        <>
          {!second ? (
            <div className="border rounded-2xl bg-muted/30">
              <div className="relative h-[355px]">
                <svg
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {shown.map((l, i) => (
                    <path
                      key={l.person.uuid}
                      d={`M50 50 C${i % 2 ? 68 : 32} 50 ${i % 2 ? 63 : 37} ${top(i)} ${i % 2 ? 84 : 16} ${top(i)}`}
                      fill="none"
                      stroke={colors[relevant(l)[0]]}
                      strokeWidth="2"
                      vectorEffect="non-scaling-stroke"
                      strokeDasharray={l.events.length ? undefined : "5 4"}
                    />
                  ))}
                </svg>
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[24%]">
                  {personLink(first)}
                </div>
                {shown.map((l, i) => (
                  <button
                    key={l.person.uuid}
                    style={{ top: top(i) + "%" }}
                    className={`absolute ${i % 2 ? "right-[2%]" : "left-[2%]"} -translate-y-1/2 w-[29%] flex gap-2 items-center border rounded-xl bg-card p-3 text-left text-sm hover:border-primary shadow-sm`}
                    onClick={() => change({ with: l.person.uuid })}
                  >
                    <Face p={l.person} />
                    <span className="min-w-0">
                      <span className="font-medium break-words">
                        {l.person.name}
                      </span>
                      <span className="mt-1 flex gap-1.5 items-center text-xs text-muted-foreground">
                        {relevant(l).map((k) => (
                          <Dot key={k} kind={k} />
                        ))}
                        {t[relevant(l)[0]]}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 border-t p-3 text-sm">
                <span className="mr-auto text-muted-foreground">{t.tip}</span>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={t.prev}
                  disabled={page === 1}
                  onClick={() => change({ page: String(page - 1) }, true)}
                >
                  <ChevronLeft />
                </Button>
                <span className="tabular-nums">
                  {offset + 1}–{offset + shown.length} {t.of} {links.length}
                </span>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={t.next}
                  disabled={offset + shown.length >= links.length}
                  onClick={() => change({ page: String(page + 1) }, true)}
                >
                  <ChevronRight />
                </Button>
              </div>
            </div>
          ) : (
            pair && (
              <div className="rounded-2xl border bg-muted/30 p-5 grid grid-cols-[28%_1fr_28%] items-center">
                {personLink(first)}
                <div className="space-y-2">
                  {relevant(pair).map((k) => (
                    <div key={k} className="flex items-center gap-2 text-sm">
                      <span
                        className="flex-1 border-t-2"
                        style={{ borderColor: colors[k] }}
                      />
                      <Dot kind={k} />
                      {t[k]}
                      <span
                        className="flex-1 border-t-2"
                        style={{ borderColor: colors[k] }}
                      />
                    </div>
                  ))}
                </div>
                {personLink(second)}
              </div>
            )
          )}
          {pair && pair.shared.length > 0 && (
            <div className="border rounded-2xl p-5 space-y-2">
              <h3 className="font-semibold">{t.org}</h3>
              {pair.shared.map((g) => (
                <p className="flex items-center gap-2 text-sm" key={g.id}>
                  <Dot kind={g.kind} />
                  {t[g.kind]} ·{" "}
                  {g.kind === "university" ? (
                    g.name
                  ) : (
                    <Link
                      className="underline"
                      href={
                        path +
                        "/" +
                        (g.kind === "party" ? "parties" : "ministries") +
                        "/" +
                        g.id
                      }
                    >
                      {g.name}
                    </Link>
                  )}
                </p>
              ))}
            </div>
          )}
          {!!events.length && (
            <div className="space-y-3">
              <h3 className="text-xl font-semibold">
                {t.events} · {events.length}
              </h3>
              {events.map(({ day, kind, other, record: r }) => (
                <article
                  key={r.story}
                  className="border rounded-xl p-4 space-y-2"
                >
                  <div className="flex gap-2 items-center text-sm">
                    <Dot kind={kind} />
                    <CourseDate
                      lang={locale}
                      prefix={t.date}
                      day={day}
                    /> · {t[kind]} ·{" "}
                    <Link
                      href={path + "?tab=journal&story=" + r.story}
                      className="underline"
                    >
                      {t.source} № {r.story}
                    </Link>
                  </div>
                  <h4 className="font-semibold">
                    {r.project} · {r.company}
                  </h4>
                  {!second && (
                    <button
                      className="underline"
                      onClick={() => change({ with: other.uuid })}
                    >
                      {other.name}
                    </button>
                  )}
                  {[r.motion, r.closing?.reply].map(
                    (e) =>
                      e && (
                        <p key={e.day} className="text-sm">
                          <Link
                            className="underline"
                            href={`/${locale}/news/${e.day}`}
                          >
                            {t.news} · <CourseDate day={e.day} lang={locale} />
                          </Link>{" "}
                          · {e === r.motion ? t.author : t.reply} ·{" "}
                          <b>{e.person?.name}</b> · {e.statement}
                        </p>
                      ),
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
