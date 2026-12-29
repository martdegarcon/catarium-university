import { CourseDateInput } from "@/components/features/course-date-input";
import { useState, useRef } from "react";
import { Search, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDictionary } from "@/hooks/use-dictionary";
import { calendarLabel, courseDate } from "@/lib/course-calendar";
import type { Fields } from "@/lib/course-exchange";

export function PublicationPicker({
  rows,
  selected,
  choose,
  posts,
  origin,
  next,
  last,
  from,
  to,
}: {
  rows: Fields[];
  selected: string;
  choose: (id: string) => void;
  posts: boolean;
  origin: string;
  next: number;
  last: number;
  from: number;
  to: number;
}) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "zh" ? zh : locale === "en" ? en : ru;
  const [query, search] = useState("");
  const [day, filter] = useState("");
  const [limit, show] = useState(30);
  const [open, toggle] = useState(false);
  const current = rows.find((r) => r.id === selected);
  const heading = useRef<HTMLButtonElement>(null);
  function pick(id: string) {
    if (id !== selected) choose(id);
    toggle(false);
    heading.current?.focus({ preventScroll: true });
  }
  const needle = query.trim().toLocaleLowerCase();
  const matches = open
    ? rows
        .filter(
          (r) =>
            (!day || +r.day === +day) &&
            (!needle ||
              [r.id, r["title_" + locale], r["body_" + locale]].some((value) =>
                value?.toLocaleLowerCase().includes(needle),
              )),
        )
        .sort((a, b) => +a.day - +b.day)
    : [];
  const title = (r: Fields) => r["title_" + locale] || r["body_" + locale];
  const available = (r: Fields) => +r.day >= next && +r.day <= last;
  const date = (r: Fields) => calendarLabel(courseDate(origin, +r.day), locale);
  const style =
    "min-h-10 w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-sm";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          ref={heading}
          variant="outline"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          <Search />
          {open
            ? t("Закрыть поиск", "Close search", "关闭搜索")
            : t("Найти публикацию", "Find a publication", "查找发布内容")}
        </Button>
        {posts && (
          <Button
            variant="outline"
            disabled={selected === "new"}
            onClick={() => pick("new")}
          >
            <Plus />
            {t("Добавить пост", "Add post", "添加帖子")}
          </Button>
        )}
      </div>
      {open && (
        <div
          className="space-y-3 rounded-xl border p-3"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              toggle(false);
              heading.current?.focus();
            }
          }}
        >
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-[2_1_14rem] space-y-1 text-sm">
              <span className="block">
                {t(
                  "Поиск по заголовку, тексту или коду",
                  "Search title, text or ID",
                  "搜索标题、正文或编号",
                )}
              </span>
              <input
                autoFocus
                type="search"
                value={query}
                className={style}
                onChange={(e) => {
                  search(e.target.value);
                  show(30);
                }}
              />
            </label>
            <label className="min-w-0 flex-[1_1_8rem] space-y-1 text-sm">
              <span className="block">
                {t("Дата публикации", "Publication date", "发布日期")}
              </span>
              <CourseDateInput
                origin={origin}
                day={+day}
                min={from}
                max={to}
                className={style}
                onDay={(n) => {
                  filter(n ? String(n) : "");
                  show(30);
                }}
              />
            </label>
            <Button
              variant="ghost"
              onClick={() => {
                search("");
                filter("");
                show(30);
              }}
            >
              {t("Сбросить", "Reset", "重置")}
            </Button>
          </div>
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {t("Найдено", "Matches", "结果")} · {matches.length} / {rows.length}
          </p>
          <div
            key={query + "-" + day}
            className="max-h-80 space-y-1 overflow-y-auto overscroll-contain"
          >
            {matches.slice(0, limit).map((r) => (
              <button
                type="button"
                data-publication={r.id}
                key={r.id}
                aria-pressed={selected === r.id}
                onClick={() => pick(r.id)}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted aria-pressed:bg-teal-600/10"
              >
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {selected === r.id && <Check className="size-4" />}
                  {date(r)} · {t("Код", "ID", "编号")} {r.id}
                  {!available(r) && (
                    <span>
                      {t(
                        "Вне срока публикации",
                        "Outside publishing window",
                        "不在发布期内",
                      )}
                    </span>
                  )}
                </span>
                <span className="mt-1 block [overflow-wrap:anywhere]">
                  {title(r)}
                </span>
              </button>
            ))}
            {matches.length > limit && (
              <Button variant="outline" onClick={() => show(limit + 30)}>
                {t("Показать ещё", "Show more", "显示更多")}
              </Button>
            )}
            {!matches.length && (
              <p className="p-2 text-sm">
                {t(
                  "Попробуйте другое слово или уберите фильтр по дню.",
                  "Try another word or clear the day.",
                  "请更换关键词或清除日期。",
                )}
              </p>
            )}
          </div>
        </div>
      )}
      {current && (
        <div className="rounded-xl bg-muted/50 p-4">
          <p className="text-sm text-muted-foreground">
            {date(current)} · {t("Код", "ID", "编号")} {current.id}
          </p>
          <p className="mt-1 font-medium [overflow-wrap:anywhere]">
            {title(current)}
          </p>
          {!available(current) && (
            <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
              {t(
                "Этот выпуск нельзя изменить для выбранной группы. Для публикации правок выберите один из будущих дней.",
                "This release cannot be changed for this group. Select a future day to publish edits.",
                "此班级无法修改该内容，请选择未来日期。",
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
