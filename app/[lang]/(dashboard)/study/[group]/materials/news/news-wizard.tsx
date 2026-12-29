"use client";

import { useMemo, useRef, useState } from "react";
import { CourseDateInput } from "@/components/features/course-date-input";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Newspaper,
  Send,
  UploadCloud,
} from "lucide-react";
import { useDictionary } from "@/hooks/use-dictionary";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  assignedDay,
  maxArticles,
  numberLimit,
  renderRow,
  suggestions,
  type NewsPlan,
  type NewsRow,
  type PublishedNews,
} from "@/lib/news-import";
import { calendarLabel, courseDate } from "@/lib/course-calendar";

const panel = "min-w-0 space-y-4 rounded-2xl border bg-card p-4 sm:p-5";
const control =
  "block w-full min-w-0 min-h-10 rounded-lg border bg-background px-3 py-2 text-sm";
const hint = "text-sm leading-5 text-muted-foreground";
const accent = "text-teal-800 dark:text-teal-300";
type State = {
  name: string;
  day: number;
  last: number;
  origin: string;
  variants: number[];
  revision: number;
  plan: PublishedNews | null;
};
export function NewsWizard({
  group,
  initial,
}: {
  group: string;
  initial: State;
}) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "ru" ? ru : locale === "zh" ? zh : en;
  const api = "/api/course-materials/news?group=" + group;
  const base = "/" + locale + "/study/" + group + "/materials";
  const { day, last, origin, variants } = initial;
  const [published, setPublished] = useState(initial.plan);
  const [revision, setRevision] = useState(initial.revision);
  const [plan, setPlan] = useState<NewsPlan>(
    initial.plan
      ? {
          ...initial.plan,
          start: initial.plan.mode === "all" ? day : initial.plan.start,
        }
      : {
          rows: [],
          source: "mixed",
          percent: 5,
          perDay: 5,
          mode: "gradual",
          start: day,
          excluded: [],
        },
  );
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false),
    [drag, setDrag] = useState(false);
  const [error, setError] = useState(""),
    [done, setDone] = useState("");
  const [confirm, setConfirm] = useState<"publish" | "restore" | null>(null);
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const { rows, source, mode, perDay, percent, start } = plan;
  const count = rows.length;
  const all = mode === "all";
  const current = rows[index];
  const [pair, setPair] = useState([
    variants[0] ?? 1,
    variants[1] ?? ((variants[0] ?? 1) === 1 ? 2 : 1),
  ]);
  const hits = useMemo(() => rows.map(suggestions), [rows]);
  const keys = useMemo(() => hits.flat().map((h) => h.key), [hits]);
  const excluded = useMemo(() => new Set(plan.excluded), [plan.excluded]);
  const selected = keys.length - excluded.size;
  const gradualFirst = all ? day : start;
  const end = assignedDay(plan, Math.max(count - 1, 0));
  const validPercent =
    Number.isInteger(percent) && percent >= 0 && percent <= numberLimit;
  const valid =
    validPercent &&
    Number.isInteger(perDay) &&
    perDay >= 1 &&
    perDay <= maxArticles &&
    Number.isInteger(start) &&
    start <= last &&
    start >= 1 &&
    end <= last;
  const visible = all
    ? count
    : Math.min(count, Math.max(0, day - start + 1) * perDay);
  const needs = Math.ceil(count / (last - start + 1));
  const date = (n: number) => calendarLabel(courseDate(origin, n), locale);
  const name = (v: number) => String(v).padStart(3, "0");
  function reset() {
    setError("");
    setConfirm(null);
    setDone("");
  }
  function patch(values: Partial<NewsPlan>) {
    reset();
    setPlan((prev) => ({ ...prev, ...values }));
  }
  function message(code: string) {
    if (/^\d+$/.test(code))
      return (
        t(
          "Проверьте заголовок и текст в строке ",
          "Check title and body in row ",
          "请检查本行标题和正文 ",
        ) + code
      );
    switch (code) {
      case "size":
        return t(
          "Слишком большая книга. До 10 МБ, 1 800 новостей и 2 млн символов.",
          "Use up to 10 MB, 1,800 articles and 2 million characters.",
          "最多 10 MB、1800 条新闻和 200 万字符。",
        );
      case "empty":
        return t(
          "После заголовков нет новостей.",
          "No news below the header.",
          "没有新闻内容。",
        );
      case "duplicate":
        return t(
          "Повторяется название столбца. Оставьте по одному.",
          "Remove duplicate column headers.",
          "请删除重复的列名。",
        );
      case "header":
        return t(
          "В первой строке нужны столбцы «Заголовок» и «Текст». Скачайте пример ниже.",
          "Use Title and Body as headers in the first row.",
          "第一行需要标题和正文。",
        );
      case "changed":
        return t(
          "День или версия ленты изменились. Обновите страницу перед публикацией.",
          "The day or feed changed. Reload before publishing.",
          "日期或新闻已更改，请刷新。",
        );
      case "denied":
        return t(
          "Группа недоступна. Проверьте вход и срок семестра.",
          "Check access and semester dates.",
          "请检查权限和学期。",
        );
      case "schedule":
        return t(
          "Проверьте дни выдачи.",
          "Check the schedule.",
          "请检查日程。",
        );
      case "file":
        return t(
          "Нужен файл .xlsx без формул, внешних ссылок и макросов.",
          "Use an .xlsx without formulas, external links or macros.",
          "请使用无公式、外部链接或宏的 .xlsx。",
        );
      default:
        return t(
          "Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.",
          "Request failed. Please try again.",
          "请求失败，请重试。",
        );
    }
  }
  async function send(file?: File, restore = false) {
    if (busy) return;
    reset();
    setBusy(true);
    try {
      const form = new FormData();
      if (file) form.set("file", file);
      else
        form.set(
          "command",
          JSON.stringify({ plan: restore ? null : plan, revision, day }),
        );
      const response = await fetch(
        api + "&action=" + (file ? "read" : "publish"),
        { method: "POST", body: form },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(message(data.error));
        return;
      }
      if (file) {
        const next: NewsRow[] = data.rows;
        setIndex(
          Math.max(
            0,
            next.findIndex((r, i) => suggestions(r, i).length > 0),
          ),
        );
        patch({
          rows: next,
          excluded: [],
          start: day,
          perDay: Math.max(
            Number.isInteger(perDay) && perDay > 0 && perDay <= maxArticles
              ? perDay
              : 5,
            Math.ceil(next.length / (last - day + 1)),
          ),
        });
        setLabel(file.name);
      } else {
        setRevision(data.revision);
        setPublished(
          restore ? null : { ...plan, origin, revision: data.revision },
        );
        if (restore) {
          setLabel("");
          setIndex(0);
          setPlan({ ...plan, rows: [], excluded: [], start: day });
        }
        setDone(
          restore
            ? t(
                "Снова видны только готовые новости курса.",
                "Course feed restored.",
                "已恢复课程新闻。",
              )
            : t(
                "Лента опубликована для группы. Студенты увидят её при обновлении страницы.",
                "Published. Students can refresh to see the feed.",
                "新闻已发布，请刷新查看。",
              ),
        );
      }
    } catch {
      setError(message("network"));
    } finally {
      setBusy(false);
    }
  }
  function option(
    active: boolean,
    title: string,
    sub: string,
    act: () => void,
  ) {
    return (
      <button
        type="button"
        onClick={act}
        aria-pressed={active}
        className={
          "flex w-full min-w-0 gap-3 rounded-xl border p-3 text-left " +
          (active ? "border-teal-600/70 bg-teal-500/5" : "hover:bg-muted/60")
        }
      >
        <span
          className={
            "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border " +
            (active
              ? "border-teal-600 bg-teal-600 text-white"
              : "border-muted-foreground/60")
          }
        >
          {active && <Check className="size-3" />}
        </span>
        <span>
          <span className="block text-sm font-semibold">{title}</span>
          <span className={hint}>{sub}</span>
        </span>
      </button>
    );
  }
  const defaultTitle = t(
    "Новости из Excel",
    "News from Excel",
    "从 Excel 导入新闻",
  );
  return (
    <section className="@container mx-auto w-full max-w-7xl space-y-5 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={hint}>
            {initial.name} · {t("Сейчас в группе", "Group date", "班级日期")}{" "}
            {date(day)}
          </p>
          <h1 className="mt-1 text-3xl font-bold">{defaultTitle}</h1>
        </div>
        <Button variant="outline" asChild>
          <Link href={base}>
            <ArrowLeft />
            {t("Материалы курса", "Course materials", "课程资料")}
          </Link>
        </Button>
      </header>
      <div
        role="status"
        className={
          "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm " +
          (done ? "border-teal-500/40 bg-teal-500/10" : "bg-muted/35")
        }
      >
        <span className="flex items-center gap-2">
          <Newspaper className={"size-4 shrink-0 " + accent} />
          {done ||
            (published
              ? t(
                  "В группе опубликовано из Excel",
                  "Published from Excel",
                  "从 Excel 发布",
                ) +
                " · " +
                published.rows.length +
                " · " +
                (published.source === "own"
                  ? t("Своя лента", "Custom only", "仅自定义")
                  : t(
                      "Вместе с курсом",
                      "Alongside course news",
                      "与课程新闻一起",
                    ))
              : t(
                  "Сейчас группа видит готовые новости курса. Предпросмотр доступен только вам.",
                  "The group sees course news. Only you see the preview.",
                  "班级当前看到课程新闻。只有您可以预览。",
                ))}
        </span>
        {published && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => {
              reset();
              setConfirm("restore");
            }}
          >
            {t("Вернуть ленту курса", "Restore course feed", "恢复课程新闻")}
          </Button>
        )}
      </div>
      {confirm === "restore" && (
        <div className={panel}>
          <p>
            {t(
              "Вернуть готовые новости курса? Для студентов, которые ещё не сдали работу, обновятся материалы и ответы для проверки.",
              "Restore the course feed and update materials and answer keys for students who have yet to submit?",
              "恢复课程新闻并更新未提交作业的资料和参考答案？",
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => send(undefined, true)}>
              {t("Да, вернуть", "Restore", "恢复")}
            </Button>
            <Button variant="outline" onClick={reset}>
              {t("Отмена", "Cancel", "取消")}
            </Button>
          </div>
        </div>
      )}
      <input
        type="file"
        className="hidden"
        ref={input}
        accept=".xlsx"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void send(f);
        }}
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (e.dataTransfer.files[0]) void send(e.dataTransfer.files[0]);
        }}
        className={
          "rounded-2xl border bg-card p-5 " +
          (drag ? "ring-2 ring-teal-500" : "")
        }
      >
        <div className="flex flex-wrap items-center gap-4">
          <span
            className={
              "grid size-11 shrink-0 place-items-center rounded-xl bg-teal-500/10 " +
              accent
            }
          >
            {busy ? <Spinner /> : <FileSpreadsheet />}
          </span>
          <div className="min-w-0 flex-1 basis-64">
            <h2 className="break-words font-semibold">
              {count
                ? label ||
                  t("Текущая загрузка", "Published workbook", "当前工作簿")
                : t(
                    "Загрузите новости одним файлом",
                    "Upload a workbook",
                    "上传工作簿",
                  )}
            </h2>
            <p className={hint}>
              {count
                ? t("Статей", "Articles", "文章") +
                  " · " +
                  count +
                  "  /  " +
                  t("Найдено чисел", "Numbers found", "数字") +
                  " · " +
                  keys.length
                : t(
                    "Перетащите .xlsx сюда или выберите файл. До 10 МБ.",
                    "Drop an .xlsx here or select a file. Up to 10 MB.",
                    "拖入 .xlsx 或选择文件，最大 10 MB。",
                  )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <a href={api + "&locale=" + locale} download>
                <Download />
                {t("Скачать пример", "Example", "下载示例")}
              </a>
            </Button>
            <Button disabled={busy} onClick={() => input.current?.click()}>
              <UploadCloud />
              {count
                ? t("Другой файл", "Change file", "更换文件")
                : t("Выбрать Excel", "Select Excel file", "选择 Excel")}
            </Button>
          </div>
        </div>
        {!count && (
          <div className="mt-5 space-y-3">
            <p className="text-sm">
              {t(
                "Одна строка — одна новость. В первой строке укажите «Заголовок» и «Текст». Можно добавить «Автор» и «Рубрика».",
                "One article per row. Use Title and Body as headers. Author and Category are optional.",
                "每行一篇新闻。首行填写标题和正文，可另加作者和分类。",
              )}
            </p>
            <div className="overflow-hidden rounded-xl border text-sm">
              <div className="grid grid-cols-[1fr_1.65fr] gap-3 bg-muted px-4 py-2 font-medium">
                <span>{t("Заголовок", "Title", "标题")}</span>
                <span>{t("Текст", "Body", "正文")}</span>
              </div>
              <div className="grid grid-cols-[1fr_1.65fr] gap-3 px-4 py-3">
                <span>
                  {t(
                    "Новый терминал в порту",
                    "New port terminal",
                    "港口新航站楼",
                  )}
                </span>
                <span>
                  {t(
                    "Терминал создаст ",
                    "The project will create ",
                    "该项目将创造 ",
                  )}
                  <b className={accent}>300</b>
                  {t(
                    " рабочих мест. Инвестиции составят ",
                    " jobs. Investment totals ",
                    " 个就业岗位，投资 ",
                  )}
                  <b className={accent}>15</b>
                  {t(" млн KAT.", " million KAT.", " 百万 KAT。")}
                </span>
              </div>
            </div>
            <p className={hint}>
              {t(
                "После загрузки выберите числа и сравните два студенческих варианта. Порядок строк определяет очередь публикации. Текст показывается на языке файла.",
                "Select numbers and compare two variants after upload. Articles follow row order in the original language.",
                "上传后选择数字并对比两个版本。文章按行顺序和原文语言显示。",
              )}
            </p>
          </div>
        )}
      </div>
      {busy && (
        <p role="status" className="flex gap-2 text-sm">
          <Spinner />
          {t("Обрабатываем данные…", "Processing…", "正在处理…")}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/50 p-3 text-sm text-red-600 dark:text-red-300"
        >
          {error}
        </p>
      )}
      <fieldset
        disabled={busy}
        className="grid min-w-0 items-start gap-5 @min-[48rem]:grid-cols-[minmax(16rem,26%)_minmax(0,1fr)]"
      >
        <aside className="min-w-0 space-y-4">
          <section className={panel}>
            <h2 className="flex items-center gap-2 font-semibold">
              <CalendarDays className="size-4" />
              {t("Что увидит группа", "Group feed", "班级新闻")}
            </h2>
            <div className="grid gap-2">
              {option(
                source === "mixed",
                t("Добавить к готовым", "Add to course news", "加入课程新闻"),
                t(
                  "Новости из Excel появятся вместе с выпусками курса.",
                  "Keep existing news and include your articles.",
                  "保留现有新闻，并加入新文章。",
                ),
                () => patch({ source: "mixed" }),
              )}
              {option(
                source === "own",
                t("Только мои новости", "My news only", "仅自定义新闻"),
                t(
                  "Скрыть готовые новости в ленте группы. Их можно вернуть.",
                  "Temporarily hide the built-in feed.",
                  "暂时隐藏课程自带新闻。",
                ),
                () => patch({ source: "own" }),
              )}
            </div>
            <h2 className="font-semibold">
              {t("Когда открывать", "Release schedule", "发布安排")}
            </h2>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
              {(["gradual", "all"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  className={
                    "min-h-10 rounded-lg p-1.5 text-sm font-medium " +
                    (mode === m
                      ? "bg-background shadow-sm"
                      : "text-muted-foreground")
                  }
                  onClick={() => {
                    if (mode !== m)
                      patch({
                        mode: m,
                        start: day,
                        perDay:
                          Number.isInteger(perDay) &&
                          perDay > 0 &&
                          perDay <= maxArticles
                            ? perDay
                            : 5,
                      });
                  }}
                >
                  {m === "gradual"
                    ? t("По дням", "Daily", "按日")
                    : t("Всё сразу", "All at once", "全部")}
                </button>
              ))}
            </div>
            {!all && (
              <div className="grid gap-3">
                <label className="flex flex-col justify-end gap-1.5 text-sm">
                  {t("Новостей в день", "Articles per day", "每日新闻")}
                  <input
                    className={control}
                    type="number"
                    min={1}
                    max={maxArticles}
                    value={perDay || ""}
                    onChange={(e) => patch({ perDay: Number(e.target.value) })}
                  />
                </label>
                <label className="flex flex-col justify-end gap-1.5 text-sm">
                  {t(
                    "Дата первой публикации",
                    "First publication date",
                    "首次发布日期",
                  )}
                  <CourseDateInput
                    className={control}
                    origin={origin}
                    max={last}
                    day={start}
                    onDay={(n) => patch({ start: n })}
                  />
                </label>
              </div>
            )}
            <p className={hint}>
              {all
                ? t(
                    "Весь файл откроется группе в день публикации.",
                    "The whole file opens on publication.",
                    "发布后立即显示整个文件。",
                  )
                : t(
                    "Лимит действует только на статьи из Excel. Если выбрать прошедшую дату, накопившиеся статьи откроются сразу. Пауза группы остановит выдачу.",
                    "The limit covers Excel only. Pausing the group pauses new releases.",
                    "限额只适用于 Excel。班级暂停时也暂停发布。",
                  )}
            </p>
            {Boolean(count) && valid && (
              <div className="space-y-1 rounded-xl bg-muted/60 p-3 text-sm">
                <b>
                  {t("Сейчас откроется", "Visible now", "立即显示")} · {visible}{" "}
                  / {count}
                </b>
                <p>
                  {date(gradualFirst)}
                  {end > gradualFirst ? " — " + date(end) : ""}
                </p>
              </div>
            )}
            {!valid && validPercent && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-300"
              >
                {start > 0 && start <= last && needs > perDay && !all
                  ? t(
                      "Чтобы уложиться в семестр, укажите новостей в день не меньше ",
                      "Minimum articles per day to fit the semester is ",
                      "每天至少发布 ",
                    ) + needs
                  : t(
                      "Проверьте дату начала и количество новостей в день.",
                      "Check start day, count and percentage.",
                      "检查日期、数量及百分比。",
                    )}
              </p>
            )}
          </section>
        </aside>
        <div className="min-w-0 space-y-4">
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  {t("Разброс значений", "Variation", "变化范围")}
                </h2>
                <p className={hint}>
                  {t(
                    "Максимальное отклонение от исходного числа",
                    "Maximum relative change",
                    "相对于原数值的最大偏差",
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span>±</span>
                <input
                  type="number"
                  min={0}
                  max={numberLimit}
                  value={percent || ""}
                  placeholder="0"
                  className={control + " max-w-20"}
                  aria-label={t("Процент изменения", "Percentage", "百分比")}
                  onChange={(e) => patch({ percent: Number(e.target.value) })}
                />
                <span>%</span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>0%</span>
              <input
                type="range"
                aria-label={t("Разброс", "Variation", "变化范围")}
                className="w-full min-w-0 flex-1 accent-teal-600"
                value={percent}
                min={0}
                max={numberLimit}
                onChange={(e) => patch({ percent: Number(e.target.value) })}
              />
              <span>{numberLimit}%</span>
            </div>
            {!validPercent && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-300"
              >
                {t(
                  "Введите целое число от 0 до 30.",
                  "Enter a whole number between 0 and 30.",
                  "请输入 0 至 30 的整数。",
                )}
              </p>
            )}
            <p className={hint}>
              {t(
                "Отметьте независимые суммы и количества. Проверьте связанные цифры, даты и номера документов. Система не сверяет их с другими источниками. Малые целые числа могут совпасть.",
                "Select independent amounts and counts. Review related figures, dates and identifiers. Other sources are not updated. Small integers may match.",
                "选择独立金额和数量。请检查相关数字、日期和编号。其他来源不变，小整数可能相同。",
              )}
            </p>
            {Boolean(count) && (
              <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-sm">
                <span className="mr-auto">
                  {t(
                    "Выбрано во всём файле",
                    "Selected in workbook",
                    "全表已选",
                  )}{" "}
                  ·{" "}
                  <strong>
                    {selected} / {keys.length}
                  </strong>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={selected === keys.length}
                  onClick={() => patch({ excluded: [] })}
                >
                  {t("Выбрать все", "Select all", "全选")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!selected}
                  onClick={() => patch({ excluded: keys })}
                >
                  {t("Снять все", "Clear all", "清空")}
                </Button>
              </div>
            )}
          </section>
          {!current ? (
            <div className="rounded-2xl border border-dashed px-5 py-9 text-center">
              <h2 className="mb-1 font-semibold">
                {t(
                  "Предпросмотр для двух студентов",
                  "Compare two students",
                  "对比两位学生",
                )}
              </h2>
              <p className={hint}>
                {t(
                  "После загрузки здесь появятся два текста с выделенными изменениями.",
                  "Upload a workbook to see differences side by side.",
                  "上传工作簿后将显示两个版本。",
                )}
              </p>
            </div>
          ) : (
            <section className={panel}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">
                  {t("Предпросмотр", "Preview", "预览")} · {index + 1} / {count}
                </h2>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t("Предыдущая новость", "Previous", "上一篇")}
                    disabled={!index}
                    onClick={() => setIndex(index - 1)}
                  >
                    <ChevronLeft />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t("Следующая новость", "Next", "下一篇")}
                    disabled={index === count - 1}
                    onClick={() => setIndex(index + 1)}
                  >
                    <ChevronRight />
                  </Button>
                </div>
              </div>
              <select
                className={control}
                aria-label={t("Новость", "Article", "新闻")}
                value={index}
                onChange={(e) => setIndex(Number(e.target.value))}
              >
                {rows.map((r, i) => (
                  <option key={i} value={i}>
                    {i + 1} · {r.title.slice(0, 110)} ·{" "}
                    {t("чисел", "numbers", "数字")} {hits[i].length}
                  </option>
                ))}
              </select>
              <div>
                <div className={"mb-1.5 " + hint}>
                  {valid ? date(assignedDay(plan, index)) + " · " : ""}
                  {t("Оригинал", "Original", "原文")}
                </div>
                <div className="max-h-64 overflow-y-auto whitespace-pre-line break-words rounded-xl bg-muted/60 p-3 text-sm leading-7">
                  {renderRow(current, hits[index], excluded, 0, 0).map(
                    (p, j) => {
                      if (!(j % 2)) return <span key={j}>{p.text}</span>;
                      const h = hits[index][Math.floor(j / 2)],
                        on = !excluded.has(h.key);
                      return (
                        <button
                          key={j}
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            const updated = new Set(excluded);
                            for (const other of hits[index])
                              if (
                                other.raw === h.raw &&
                                other.money === h.money &&
                                other.percent === h.percent
                              ) {
                                if (on) updated.add(other.key);
                                else updated.delete(other.key);
                              }
                            patch({ excluded: [...updated] });
                          }}
                          className={
                            "inline-flex items-center gap-0.5 rounded-md border px-1 font-semibold leading-5 " +
                            (on
                              ? "border-teal-600/50 bg-teal-600/10 " + accent
                              : "border-dashed border-muted-foreground text-muted-foreground")
                          }
                        >
                          {on && <Check className="size-3" />}
                          {h.raw}
                        </button>
                      );
                    },
                  )}
                </div>
                <p className={"mt-2 " + hint}>
                  {hits[index].length
                    ? t(
                        "Нажмите на число, чтобы включить или исключить его во всей этой новости.",
                        "Click a number to toggle it throughout this article.",
                        "点击数字可在整篇文章中切换。",
                      )
                    : t(
                        "Подходящих чисел нет. У всех студентов будет исходный текст.",
                        "No matching numbers. Everyone sees the original.",
                        "没有合适的数字，所有学生看到原文。",
                      )}
                </p>
              </div>
              <div
                className="grid gap-3 @min-[37rem]:grid-cols-2"
                data-news-preview
              >
                {pair.map((v, k) => {
                  const parts = renderRow(
                    current,
                    hits[index],
                    excluded,
                    validPercent ? percent : 0,
                    v,
                  );
                  return (
                    <article
                      key={k}
                      className="min-w-0 space-y-3 rounded-xl border p-3"
                    >
                      {variants.length > 2 ? (
                        <select
                          aria-label={
                            t("Студент", "Student", "学生") + " " + (k + 1)
                          }
                          className={control}
                          value={v}
                          onChange={(e) =>
                            setPair(
                              pair.map((x, i) =>
                                k === i ? Number(e.target.value) : x,
                              ),
                            )
                          }
                        >
                          {variants.map((x) => (
                            <option
                              key={x}
                              disabled={pair[1 - k] === x}
                              value={x}
                            >
                              {t("Вариант", "Variant", "版本")} № {name(x)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <h3 className={"text-sm font-semibold " + accent}>
                          {variants.includes(v)
                            ? t("Вариант", "Variant", "版本")
                            : t("Пример", "Example", "示例")}{" "}
                          № {name(v)}
                        </h3>
                      )}
                      <div className="max-h-80 overflow-y-auto whitespace-pre-line break-words text-sm leading-6">
                        {parts.map((p, i) =>
                          p.changed ? (
                            <mark
                              key={i}
                              className="rounded bg-amber-200 px-0.5 font-semibold text-stone-950"
                            >
                              {p.text}
                            </mark>
                          ) : (
                            <span key={i}>{p.text}</span>
                          ),
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
              <p className={hint}>
                {t(
                  "Выделены отличия от оригинала. У каждого студента значения закреплены за вариантом.",
                  "Changes from the original are highlighted. Values stay fixed for each variant.",
                  "突出显示与原文不同的内容。每个版本的数值保持不变。",
                )}
              </p>
            </section>
          )}
        </div>
      </fieldset>
      {Boolean(count) && (
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1 basis-64">
              <h2 className="font-semibold">
                {initial.name} · {count} {t("из Excel", "from Excel", "篇文章")}
              </h2>
              <p className={hint}>
                {source === "own"
                  ? t(
                      "В ленте группы будут только эти статьи.",
                      "Only these articles will be visible.",
                      "只显示这些文章。",
                    )
                  : t(
                      "Статьи дополнят готовые новости курса.",
                      "Articles will be added to the course feed.",
                      "文章将加入课程新闻。",
                    )}{" "}
                {published &&
                  t(
                    "Эта публикация заменит предыдущую загрузку Excel.",
                    "This replaces the previous workbook.",
                    "本次发布将替换先前的工作簿。",
                  )}
              </p>
            </div>
            {confirm !== "publish" ? (
              <Button
                disabled={!valid || busy}
                onClick={() => {
                  reset();
                  setConfirm("publish");
                }}
              >
                <Send />
                {t("Опубликовать", "Publish", "发布")}
              </Button>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={busy} onClick={reset}>
                  {t("Отмена", "Cancel", "取消")}
                </Button>
                <Button disabled={!valid || busy} onClick={() => send()}>
                  {t(
                    "Подтвердить публикацию",
                    "Confirm publication",
                    "确认发布",
                  )}
                </Button>
              </div>
            )}
          </div>
          {confirm === "publish" && (
            <p role="status">
              {t(
                "Доступно сразу после публикации",
                "Visible immediately",
                "立即显示",
              )}{" "}
              · {visible} / {count}.{" "}
              {t(
                "После публикации обновятся данные и ответы для проверки всех ещё не сданных работ. Сданные работы сохранят прежние данные и оценки.",
                "Publishing updates the data and answer keys for work each student has yet to submit. Submitted work keeps its previous data and grade.",
                "发布后，尚未提交的作业将更新数据和参考答案。已提交作业保留原有数据和成绩。",
              )}
            </p>
          )}
          {done && (
            <p role="status" className={accent}>
              {done}
            </p>
          )}
          {error && <p className="text-red-600 dark:text-red-300">{error}</p>}
        </section>
      )}
    </section>
  );
}
