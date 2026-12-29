"use client";
import { CourseDateInput } from "@/components/features/course-date-input";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDictionary } from "@/hooks/use-dictionary";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { titleFor } from "./section-cards";
import { PublicationPicker } from "./publication-picker";
import {
  Pencil,
  FileSpreadsheet,
  ArrowLeft,
  Download,
  UploadCloud,
  ChevronRight,
} from "lucide-react";
import { SectionHelp, PoliticiansGuide, fieldLabel } from "./section-help";
import {
  captions,
  isMaterial,
  isPublication,
  columns,
  sheets,
  usesDayRange,
  type Scope,
  type Catalogue,
  type Report,
  type Fields,
  type Section,
} from "@/lib/course-exchange";
import { calendarLabel, courseDate } from "@/lib/course-calendar";

const input =
  "mt-1.5 block min-h-10 w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-sm";
const panel = "space-y-4 rounded-2xl border bg-card p-5";
export function Exchange({
  scope,
  initial,
  counts,
  politicians,
}: {
  counts: number[];
  politicians: { id: string; name: string }[];
  scope: Scope;
  initial: Catalogue;
}) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "ru" ? ru : locale === "zh" ? zh : en;
  const base = "/" + locale + "/study/" + scope.group + "/materials";
  const api =
    "/api/course-materials/exchange?" +
    new URLSearchParams({
      group: scope.group,
      section: scope.section,
      from_day: String(scope.from_day),
      to_day: String(scope.to_day),
      locale,
    });
  const [packet, show] = useState<import("@/lib/course-exchange").Packet>();
  const [recipient, chooseRecipient] = useState(0);
  const [version, chooseVersion] = useState("");
  const [done, finish] = useState("");
  const router = useRouter();
  const [pending, navigate] = useTransition();
  const [section, setSection] = useOptimistic(scope.section);
  const ranged = usesDayRange(section);
  const references = scope.section === "References";
  const [start, setStart] = useState(String(scope.from_day)),
    [end, setEnd] = useState(String(scope.to_day));
  const [file, setFile] = useState<File>();
  const [compare, setCompare] = useState(false);
  const [mode, modeSet] = useState<"file" | "form">("file");
  const [result, setResult] = useState<Report>();
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [targets, target] = useState([scope.group]);
  const [day, when] = useState(
    String(initial.groups.find((g) => g.id === scope.group)?.next ?? 1),
  );
  const [key, select] = useState("");
  const [fields, setFields] = useState<Fields>({});
  const [focus, setFocus] = useState("body_ru");
  const current = useRef<HTMLTextAreaElement | null>(null);
  const id = useRef("");
  const single = sheets(scope.section).length === 1;
  const sheet = sheets(scope.section)[0];
  const rows = initial.rows[sheet];
  const materials = scope.section === "materials" || isMaterial(scope.section);
  const asDate = (n: number) =>
    calendarLabel(courseDate(initial.origin, n), locale);
  const group = initial.groups.find((g) => g.id === scope.group);
  const options = initial.groups.filter((g) => targets.includes(g.id));
  const earliest = Math.max(1, ...options.map((g) => g.next)),
    last = Math.min(180, ...options.map((g) => g.last));
  function clear() {
    chooseVersion("");
    finish("");
    setResult(undefined);
    fail("");
    id.current = "";
  }
  function edit(row: string) {
    clear();
    select(row);
    current.current = null;
    setFocus("body_" + locale);
    const data = rows.find((r) => r.id === row);
    setFields(
      data ??
        Object.fromEntries(
          columns(sheet).map((k) => [
            k,
            k === "id"
              ? "new-001"
              : sheet === "Posts" &&
                  k === "day" &&
                  group &&
                  Math.max(group.next, scope.from_day) <=
                    Math.min(group.last, scope.to_day)
                ? String(Math.max(group.next, scope.from_day))
                : "",
          ]),
        ),
    );
  }
  function insert(value: string) {
    if (!value) return;
    const [type, name] = value.split(":");
    const text = fields[focus] ?? "";
    const a = current.current?.selectionStart ?? text.length,
      b = current.current?.selectionEnd ?? a;
    const f = {
      ...fields,
      [focus]: text.slice(0, a) + "{{" + value + "}}" + text.slice(b),
    };
    if (type === "fact")
      f.fact_ids = [
        ...new Set([...f.fact_ids.split(",").filter(Boolean), name]),
      ].join(",");
    clear();
    setFields(f);
  }
  async function act(action: "validate" | "publish" | "cancel") {
    wait(true);
    fail("");
    if (!id.current) id.current = crypto.randomUUID();
    try {
      const payload = {
        source: scope.group,
        requestId: id.current,
        action,
        ...(action === "cancel"
          ? { batchId: packet!.batchId }
          : action === "publish"
            ? {
                batchId: packet!.batchId,
                groups: packet!.groups,
                effectiveDay: packet!.effectiveDay,
                digest: packet!.digest,
                baseRevision: packet!.baseRevision,
              }
            : {
                baseRevision: initial.revision,
                groups: targets,
                effectiveDay: Number(day),
                [version.split("/")[0]]: version.split("/")[1],
              }),
      };
      const res = await fetch(
        "/api/course-materials/publication?locale=" + locale,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      id.current = "";
      if (!res.ok) {
        fail(
          [
            data.error,
            data.path,
            ...(data.changedRows ?? []).map(
              (r: { sheet: string; id: string }) => r.sheet + " · " + r.id,
            ),
          ].join(" · "),
        );
        if (res.status === 409 || res.status === 404) show(undefined);
        return;
      }
      if (action === "validate") {
        show(data);
        chooseRecipient(0);
      } else {
        show(undefined);
        clear();
        finish(data.status);
      }
    } catch {
      fail(t("Повторите запрос", "Retry request", "请重试"));
    } finally {
      wait(false);
    }
  }
  async function send(action: "check" | "confirm" | "validate") {
    const format =
      mode === "form"
        ? "form"
        : file?.name.toLowerCase().endsWith(".csv")
          ? "csv"
          : "xlsx";
    const form = new FormData();
    if (mode === "form") form.set("fields", JSON.stringify(fields));
    else if (file) form.set("file", file);
    else return;
    if (action === "check") setResult(undefined);
    if (action === "check" || !id.current) id.current = crypto.randomUUID();
    form.set(
      "meta",
      JSON.stringify({
        requestId: id.current,
        revision: initial.revision,
        action,
        ...(action !== "check"
          ? {
              groups: targets,
              effectiveDay: Number(day),
              digest: result?.digest,
            }
          : {}),
      }),
    );
    wait(true);
    fail("");
    try {
      const res = await fetch(api + "&format=" + format, {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok && !data.errors?.length) throw Error();
      if (action === "validate") {
        id.current = "";
        if (!res.ok) {
          fail(
            [data.error ?? data.errors[0].message, data.path]
              .filter(Boolean)
              .join(" · "),
          );
          return;
        }
        show(data);
        chooseRecipient(0);
        return;
      }
      setResult(data);
      if (action === "check") id.current = "";
    } catch {
      fail(
        t(
          "Не удалось получить ответ. Повторите запрос.",
          "No response. Retry the request.",
          "未收到响应，请重试。",
        ),
      );
    } finally {
      wait(false);
    }
  }
  function renderField(col: string) {
    const value = fields[col] ?? "";
    const onChange = (e: { target: { value: string } }) => {
      clear();
      setFields({ ...fields, [col]: e.target.value });
    };
    return (
      <label key={col} className="min-w-0 text-sm">
        {col === "day" && isPublication(sheet)
          ? t("Дата публикации", "Publication date", "发布日期")
          : fieldLabel(col, t)}
        {!isPublication(sheet) && (
          <span className="mb-1 block text-xs text-muted-foreground">
            {col}
          </span>
        )}
        {sheet === "Posts" &&
          col.startsWith("title_") &&
          t(" · необязательно", " · optional", " · 可选")}
        {isPublication(sheet) && col === "day" ? (
          <CourseDateInput
            day={+value}
            origin={initial.origin}
            readOnly={key !== "new"}
            min={key === "new" ? Math.max(scope.from_day, group?.next ?? 1) : 1}
            max={scope.to_day}
            className={input}
            onDay={(n) => onChange({ target: { value: n ? String(n) : "" } })}
          />
        ) : sheet === "Posts" && col === "kind" && key === "new" ? (
          <select
            className={input}
            name={col}
            value={value}
            onChange={onChange}
          >
            <option value="">
              {t("Выберите площадку", "Choose a channel", "选择平台")}
            </option>
            <option value="blog">{t("Блог", "Blog", "博客")}</option>
            <option value="vk">VK</option>
            <option value="telegram">Telegram</option>
          </select>
        ) : /_(ru|en|zh)$/.test(col) ? (
          <textarea
            className={
              input +
              " [field-sizing:content] " +
              (col.startsWith("title_") ? "" : "min-h-28")
            }
            rows={col.startsWith("title_") ? 2 : 5}
            readOnly={sheet === "Companies" && col.startsWith("name_")}
            name={col}
            value={value}
            onChange={onChange}
            onFocus={(e) => {
              setFocus(col);
              current.current = e.target;
            }}
          />
        ) : (
          <input
            className={input}
            name={col}
            value={value}
            onChange={onChange}
            readOnly={
              key !== "new" &&
              (col === "id" ||
                (sheet === "Companies" && col === "currency") ||
                (isPublication(sheet) && col !== "fact_ids"))
            }
          />
        )}
      </label>
    );
  }
  const ready =
    !pending &&
    (!ranged || (+start === scope.from_day && +end === scope.to_day));
  function openSection(next: Section, first = +start, lastDay = +end) {
    const query = new URLSearchParams({ section: next });
    if (usesDayRange(next)) {
      // Switching sections must still work with a partially typed range.
      if (
        !Number.isInteger(first) ||
        !Number.isInteger(lastDay) ||
        first < 1 ||
        lastDay > 180 ||
        first > lastDay ||
        !ranged
      ) {
        first = 1;
        lastDay = 180;
      }
      query.set("from_day", String(first));
      query.set("to_day", String(lastDay));
      if (
        next === scope.section &&
        first === scope.from_day &&
        lastDay === scope.to_day
      ) {
        setStart(String(first));
        setEnd(String(lastDay));
        return;
      }
    }
    navigate(() => {
      setSection(next);
      router.push(base + "/exchange?" + query, { scroll: false });
    });
  }
  const empty = t("пусто", "empty", "空");
  return (
    <section className="max-w-5xl mx-auto space-y-5 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            {group?.name} ·{" "}
            {t("Обмен XLSX и CSV", "XLSX and CSV exchange", "XLSX 和 CSV 交换")}
          </p>
          <h1 className="mt-1 text-3xl font-bold">{t(...titleFor(section))}</h1>
        </div>
        <Button variant="outline" asChild>
          <Link href={base + "/exchange"}>
            <ArrowLeft />
            {t("Все разделы", "All sections", "所有板块")}
          </Link>
        </Button>
      </header>
      {section === "News" && !done && !packet && (
        <Button asChild>
          <Link href={base + "/news"}>
            <FileSpreadsheet />
            {t(
              "Свои новости из Excel",
              "Import news from Excel",
              "从 Excel 导入新闻",
            )}
          </Link>
        </Button>
      )}
      {done && (
        <p role="status" className={panel}>
          {done === "published"
            ? t("Редакция опубликована", "Version published", "版本已发布")
            : t(
                "Публикация отменена",
                "Publication cancelled",
                "已取消发布",
              )}{" "}
          ·{" "}
          <a
            href={base + "/exchange"}
            className="inline-flex min-h-9 items-center rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            {t("К материалам", "Back to materials", "返回资料")}
          </a>
        </p>
      )}
      {!done && !packet && (
        <>
          {single && !references && !result?.version && !version && (
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={t("Способ изменения", "Editing method", "编辑方式")}
            >
              <Button
                variant={mode === "form" ? "default" : "outline"}
                aria-pressed={mode === "form"}
                disabled={pending || busy}
                onClick={() => {
                  if (mode === "form") return;
                  setStart(String(scope.from_day));
                  setEnd(String(scope.to_day));
                  setFile(undefined);
                  modeSet("form");
                  const future =
                    isPublication(sheet) && group
                      ? rows
                          .filter(
                            (r) => +r.day >= group.next && +r.day <= group.last,
                          )
                          .sort((a, b) => +a.day - +b.day)[0]
                      : undefined;
                  edit(future?.id ?? rows[0]?.id ?? "new");
                }}
              >
                <Pencil />
                {t("Изменить на сайте", "Edit online", "在线编辑")}
              </Button>
              <Button
                variant={mode === "file" ? "default" : "outline"}
                aria-pressed={mode === "file"}
                disabled={pending || busy}
                onClick={() => {
                  if (mode === "file") return;
                  modeSet("file");
                  clear();
                }}
              >
                <FileSpreadsheet />
                {t("XLSX и CSV", "XLSX and CSV", "XLSX 和 CSV")}
              </Button>
            </div>
          )}
          {mode === "file" && (
            <form
              method="get"
              className={panel}
              onSubmit={(e) => {
                e.preventDefault();
                if (!pending && !busy && ranged) openSection(section);
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-semibold">
                  <Download className="size-4" />
                  {references
                    ? t(
                        "Список политиков и коды",
                        "Politicians and codes",
                        "政治人物与代码",
                      )
                    : t(
                        "Скачать текущие данные",
                        "Download current data",
                        "下载当前数据",
                      )}
                </h2>
                {ranged && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <button
                      type="button"
                      disabled={busy || pending}
                      className="inline-flex min-h-9 items-center rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted"
                      onClick={() => openSection(section, 1, 180)}
                    >
                      {t("Весь семестр", "Full semester", "整个学期")}
                    </button>
                    {group && group.next <= group.last && (
                      <button
                        type="button"
                        disabled={busy || pending}
                        className="inline-flex min-h-9 items-center rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted"
                        onClick={() =>
                          openSection(section, group.next, group.last)
                        }
                      >
                        {t(
                          "Будущие публикации",
                          "Upcoming group days",
                          "班级未来日期",
                        )}{" "}
                        · {asDate(group.next)} — {asDate(group.last)}
                      </button>
                    )}
                  </div>
                )}
              </div>
              <fieldset
                disabled={busy || pending}
                aria-busy={pending}
                className={
                  ranged
                    ? "grid min-w-0 grid-cols-2 gap-4 items-end md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                    : "min-w-0"
                }
              >
                <input type="hidden" name="section" value={section} />
                {ranged && (
                  <>
                    <label className="min-w-0">
                      {t("С даты", "From", "开始日期")}
                      <CourseDateInput
                        className={input}
                        origin={initial.origin}
                        day={+start}
                        required
                        onDay={(n) => setStart(n ? String(n) : "")}
                      />
                      <input type="hidden" name="from_day" value={start} />
                    </label>
                    <label className="min-w-0">
                      {t("По дату включительно", "Through", "截至日期")}
                      <CourseDateInput
                        className={input}
                        origin={initial.origin}
                        day={+end}
                        min={+start || 1}
                        required
                        onDay={(n) => setEnd(n ? String(n) : "")}
                      />
                      <input type="hidden" name="to_day" value={end} />
                    </label>
                    <Button
                      type="submit"
                      className="col-span-2 h-10 md:col-span-1"
                    >
                      {t("Применить", "Apply", "应用")}
                    </Button>
                  </>
                )}
              </fieldset>
              {pending ? (
                <div
                  role="status"
                  className="flex min-h-24 items-center justify-center gap-2 rounded-lg bg-muted text-sm"
                >
                  <Spinner role="presentation" aria-hidden="true" />
                  {t("Загружаем раздел", "Loading section", "正在加载")} ·{" "}
                  {t(...captions[section])}
                </div>
              ) : !ready ? (
                <p role="status" className="rounded-lg bg-muted p-3 text-sm">
                  {t(
                    "Выберите даты и нажмите «Применить», чтобы обновить выборку.",
                    "Choose dates and click Apply to update the selection.",
                    "输入第 1 至 180 天内的日期范围，然后点击“应用”更新选择。",
                  )}
                </p>
              ) : (
                <SectionHelp
                  section={section}
                  politicians={politicians.length}
                  t={t}
                />
              )}
              {ready && (
                <ul
                  className={
                    single ? "text-sm" : "grid gap-2 sm:grid-cols-2 text-sm"
                  }
                >
                  {sheets(scope.section).map((name, i) => (
                    <li
                      className="flex items-baseline justify-between gap-3 border-b py-1"
                      key={name}
                    >
                      {single ? (
                        <span className="text-muted-foreground">
                          {t("Строк в таблице", "Rows in file", "文件行数")}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="inline-flex flex-wrap items-center gap-1 rounded-md px-2 py-1 text-left hover:bg-muted"
                          disabled={busy}
                          onClick={() => openSection(name)}
                        >
                          {t(...titleFor(name))}
                          <span className="ml-1 text-xs text-muted-foreground">
                            {name}
                          </span>
                          <ChevronRight className="size-4" />
                        </button>
                      )}
                      <strong className="tabular-nums">{counts[i]}</strong>
                    </li>
                  ))}
                </ul>
              )}
              {ready && (
                <div className="flex items-center gap-4 flex-wrap">
                  {["xlsx", ...(single ? ["csv"] : [])].map((f) => (
                    <Button
                      variant={f === "xlsx" ? "default" : "outline"}
                      key={f}
                      asChild
                    >
                      <a href={api + "&format=" + f}>
                        {t("Скачать", "Download", "下载")} {f.toUpperCase()}
                      </a>
                    </Button>
                  ))}
                  {!single && (
                    <p className="text-sm text-muted-foreground">
                      {t(
                        "Для CSV или правки одной строки выберите отдельный лист.",
                        "Choose a single sheet for CSV or one-row editing.",
                        "请选择一个工作表以使用 CSV 或编辑单行。",
                      )}
                    </p>
                  )}
                </div>
              )}
            </form>
          )}
          {ready && references && (
            <>
              <PoliticiansGuide t={t} people={politicians} />
              <button
                type="button"
                className="inline-flex min-h-10 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted"
                aria-expanded={compare}
                disabled={busy}
                onClick={() => {
                  setCompare(!compare);
                  clear();
                  setFile(undefined);
                }}
              >
                {compare
                  ? t("Закрыть сверку", "Close comparison", "关闭核对")
                  : t(
                      "Сверить ранее скачанный справочник",
                      "Compare a previous reference export",
                      "核对之前下载的参考表",
                    )}
              </button>
            </>
          )}
          {ready && materials && (
            <div className="text-sm space-y-2">
              <p>
                {group && group.next <= group.last
                  ? t(
                      `Изменения для группы можно запланировать с ${asDate(group.next)} по ${asDate(group.last)}. Предыдущие дни сохранятся.`,
                      `Publish for this group on days ${group.next}–${group.last}. Edit only upcoming releases. Open materials will be preserved.`,
                      `该班级可在第 ${group.next} 至 ${group.last} 天发布。仅编辑未来的内容，已公开的材料将保留。`,
                    )
                  : t(
                      "В группе не осталось дней для публикации. Выгрузка доступна.",
                      "No days remain for publication. You can still export data.",
                      "班级没有可发布的日期。仍可导出数据。",
                    )}
              </p>
              {mode === "file" && (
                <details>
                  <summary className="cursor-pointer font-medium">
                    {t(
                      "Как заполнить книгу",
                      "How to edit the workbook",
                      "如何填写工作簿",
                    )}
                  </summary>
                  <ul className="list-disc space-y-1 pl-5 mt-2">
                    <li>
                      {t(
                        "Сохраните Meta, References и названия колонок. Для новой строки используйте ID new-001, new-002 и далее. Пропуск строк не удаляет данные.",
                        "Keep Meta, References and the column names. Use new-001, new-002 and so on for new IDs. Omitting rows does not delete them.",
                        "保留 Meta、References 和列名。新行的编号使用 new-001、new-002 等。省略行不会删除数据。",
                      )}
                    </li>
                    <li>
                      {t(
                        "В News и LaborNews меняйте текст и заголовок существующей новости. В Posts для нового поста укажите в kind blog, vk или telegram. Сохраните переменные во всех трёх переводах. Суффиксы #2 и #3 обозначают варианты текста.",
                        "In News and LaborNews, edit existing titles and text. For new Posts set kind to blog, vk or telegram. Keep variables in all three translations. #2 and #3 mark alternative texts.",
                        "在 News 和 LaborNews 中编辑现有标题和正文。新增 Posts 时将 kind 设为 blog、vk 或 telegram。保留三种语言的变量。#2 和 #3 表示不同版本。",
                      )}
                    </li>
                    <li>
                      {t(
                        "В Jobs укажите зарплату в целых KAT и каждое требование с новой строки. В Production используйте первое число месяца в формате ГГГГ-ММ-ДД. В Companies меняйте базовые показатели действующих компаний. События курса учитываются отдельно.",
                        "In Jobs use whole KAT for pay and one requirement per line. In Production enter the first of the month as YYYY-MM-DD. Companies lists base figures for existing firms. Course events apply separately.",
                        "Jobs 中薪资使用整数 KAT，每行填写一项要求。Production 中按 YYYY-MM-DD 填写每月首日。Companies 中为现有企业基础值，课程事件另计。",
                      )}
                    </li>
                  </ul>
                </details>
              )}
            </div>
          )}
          {ready &&
            materials &&
            ((initial.imports?.length ?? 0) > 0 ||
              (initial.history?.length ?? 0) > 1) && (
              <label className="block">
                {t("Версия для проверки", "Version to review", "待检查版本")}
                <select
                  disabled={busy}
                  value={version}
                  className={input}
                  onChange={(e) => {
                    clear();
                    chooseVersion(e.target.value);
                    target([scope.group]);
                  }}
                >
                  <option value="">
                    {t("Файл или строка", "File or row", "文件或单行")}
                  </option>
                  {initial.imports?.map((v) => (
                    <option key={v.id} value={"version/" + v.id}>
                      {t("Импорт", "Import", "导入")} {v.revision} · {v.section}
                    </option>
                  ))}
                  {initial.history?.slice(1).map((v) => (
                    <option key={v.id} value={"restore/" + v.id}>
                      {t("Восстановить", "Restore", "恢复")} ·{" "}
                      {v.day
                        ? calendarLabel(
                            courseDate(initial.origin, v.day),
                            locale,
                          )
                        : t("Исходная редакция", "Initial version", "初始版本")}
                    </option>
                  ))}
                </select>
              </label>
            )}
          {!result?.version && !version && (!references || compare) && (
            <fieldset
              hidden={!ready}
              disabled={busy || !ready}
              className={panel}
            >
              <h2 className="flex items-center gap-2 font-semibold">
                {mode === "form" ? (
                  <Pencil className="size-5" />
                ) : (
                  <UploadCloud className="size-5" />
                )}
                {mode === "form"
                  ? t("Редактирование записи", "Edit record", "编辑记录")
                  : references
                    ? t(
                        "Сверка справочника",
                        "Compare references",
                        "核对参考表",
                      )
                    : t("Загрузить изменения", "Upload changes", "如何修改")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {mode === "form"
                  ? isPublication(sheet)
                    ? t(
                        "Выберите выпуск, исправьте текст и проверьте изменения. Сохраните переменные в двойных фигурных скобках во всех переводах.",
                        "Choose a publication, edit the text and check your changes. Keep placeholders in double braces in every language.",
                        "选择发布内容，编辑并检查更新。保留各语言中的双花括号变量。",
                      )
                    : t(
                        "Выберите запись, внесите правки и нажмите «Проверить изменения».",
                        "Select a record, edit it and check your changes.",
                        "选择记录，修改并检查。",
                      )
                  : references
                    ? t(
                        "Выберите выгрузку этой группы в XLSX или CSV. Сверка покажет число совпавших строк или укажет расхождения. Данные группы останутся прежними.",
                        "Choose this group’s XLSX or CSV export to see how many rows match or where they differ. This leaves group data unchanged.",
                        "选择此班级导出的 XLSX 或 CSV 文件，查看匹配行数或差异。核对不会更改班级数据。",
                      )
                    : t(
                        "До 10 МиБ и 10 000 строк. Проверка файла не меняет данные группы.",
                        "Up to 10 MiB and 10,000 rows. Checking the file leaves group data unchanged.",
                        "最多 10 MiB 和 10,000 行。检查文件不会更改班级数据。",
                      )}
              </p>
              {mode === "file" ? (
                <label
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/20 px-4 py-5 text-center text-sm hover:border-teal-600 focus-within:ring-2 focus-within:ring-ring"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (busy || !ready) return;
                    const items = e.dataTransfer.files;
                    clear();
                    setFile(items.length === 1 ? items[0] : undefined);
                    if (items.length !== 1)
                      fail(
                        t(
                          "Выберите один файл",
                          "Choose one file",
                          "请选择一个文件",
                        ),
                      );
                  }}
                >
                  <UploadCloud className="size-6 text-muted-foreground" />
                  <span className="font-semibold">
                    {file
                      ? file.name
                      : t(
                          single
                            ? "Перетащите XLSX или CSV сюда"
                            : "Перетащите XLSX сюда",
                          "Drag a file here",
                          "拖放文件至此",
                        )}
                  </span>
                  <span className="rounded-md border bg-background px-4 py-2 font-medium">
                    {file
                      ? t("Выбрать другой файл", "Replace file", "替换文件")
                      : t("Выбрать файл", "Choose file", "选择文件")}
                  </span>
                  <span className="sr-only">
                    {references
                      ? t("Файл для сверки", "File to compare", "待核对文件")
                      : t(
                          "Файл с вашими правками",
                          "Edited file",
                          "修改后的文件",
                        )}
                  </span>
                  <input
                    type="file"
                    className="sr-only"
                    accept={single ? ".xlsx,.csv" : ".xlsx"}
                    onChange={(e) => {
                      const next = e.target.files?.[0];
                      if (next) {
                        setFile(next);
                        clear();
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
              ) : (
                <>
                  {isPublication(sheet) ? (
                    <PublicationPicker
                      rows={rows}
                      selected={key}
                      choose={edit}
                      posts={sheet === "Posts"}
                      origin={initial.origin}
                      next={group?.next ?? 1}
                      last={group?.last ?? 180}
                      from={scope.from_day}
                      to={scope.to_day}
                    />
                  ) : (
                    <label className="block">
                      {t("Запись", "Record", "记录")}
                      <select
                        className={input}
                        value={key}
                        onChange={(e) => edit(e.target.value)}
                      >
                        {rows.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.id} ·{" "}
                            {(
                              r["title_" + locale] ||
                              r["body_" + locale] ||
                              r["statement_" + locale] ||
                              r["product_" + locale] ||
                              r["name_" + locale] ||
                              r.operation ||
                              ""
                            ).slice(0, 55)}
                          </option>
                        ))}
                        {sheet !== "Companies" && (
                          <option value="new">
                            {t("Новая запись", "New record", "新记录")}
                          </option>
                        )}
                      </select>
                    </label>
                  )}
                  {isPublication(sheet) ? (
                    <>
                      {key === "new" && (
                        <p className="text-sm">
                          {t(
                            "Укажите дату, площадку, автора и тему. Заполните либо код автора, либо его роль. Заголовок можно пропустить сразу во всех трёх языках.",
                            "Enter a day, channel, author and subject. Provide either an author ID or a role. Titles may be omitted in all three languages.",
                            "请选择日期、平台、作者及主题。填写作者编号或角色。三种语言均可省略标题。",
                          )}
                        </p>
                      )}
                      <details
                        key={key}
                        open={key === "new"}
                        className="rounded-xl border p-3 text-sm"
                      >
                        <summary className="cursor-pointer font-medium">
                          {t(
                            "День, автор и связи публикации",
                            "Day, author and references",
                            "日期、作者和关联",
                          )}
                        </summary>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {columns(sheet)
                            .filter((col) => !col.match(/_(ru|en|zh)$/))
                            .map(renderField)}
                        </div>
                      </details>
                      {(["ru", "en", "zh"] as const)
                        .slice()
                        .sort(
                          (a, b) => Number(b === locale) - Number(a === locale),
                        )
                        .map((lang) => (
                          <fieldset
                            key={lang}
                            className="grid min-w-0 gap-3 border-t pt-3"
                          >
                            <legend className="pr-3 font-semibold">
                              {
                                { ru: "Русский", en: "English", zh: "中文" }[
                                  lang
                                ]
                              }
                            </legend>
                            {renderField("title_" + lang)}
                            {renderField("body_" + lang)}
                          </fieldset>
                        ))}
                    </>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {columns(sheet).map(renderField)}
                    </div>
                  )}
                  {isPublication(sheet) && (
                    <label className="block">
                      {t(
                        "Вставить переменную в",
                        "Insert variable into",
                        "插入变量到",
                      )}{" "}
                      {fieldLabel(focus, t)} · {focus.slice(-2).toUpperCase()}
                      <select
                        className={input}
                        value=""
                        onChange={(e) => insert(e.target.value)}
                      >
                        <option value="">
                          {t("Выберите поле", "Select a field", "选择字段")}
                        </option>
                        {initial.rows.References.filter(
                          (r) =>
                            ["role", "fact"].includes(r.type) &&
                            +r.valid_from <= +fields.day &&
                            +r.valid_to >= +fields.day,
                        ).map((r) => (
                          <option value={r.type + ":" + r.id} key={r.id}>
                            {r["label_" + locale]} · {r.id}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </>
              )}
              {!references && (
                <details className="text-sm text-muted-foreground">
                  <summary className="cursor-pointer font-medium text-foreground">
                    {t(
                      "Что произойдёт после проверки",
                      "What happens after checking",
                      "检查后会发生什么",
                    )}
                  </summary>
                  <p className="mt-2">
                    {materials
                      ? t(
                          "Сверьте изменения, выберите группу и дату начала. Перед подтверждением публикации посмотрите результат. Уже открытые дни сохранятся.",
                          "Review changes and choose the group and starting day. Preview, then confirm publication.",
                          "核对改动，选择班级和起始日期，预览后确认发布。",
                        )
                      : t(
                          "Подтвердите импорт. Чтобы студенты получили задание, выдайте его отдельно из банка.",
                          "Confirm the import, then assign work from the bank.",
                          "确认导入后，请从题库布置作业。",
                        )}
                  </p>
                </details>
              )}
              <Button
                disabled={busy || (mode === "file" && !file)}
                onClick={() => send("check")}
              >
                {busy && !result && (
                  <Spinner role="presentation" aria-hidden="true" />
                )}
                {references
                  ? t("Сверить справочник", "Compare references", "核对参考表")
                  : t("Проверить изменения", "Check changes", "检查更改")}
              </Button>
            </fieldset>
          )}
          {(sheet === "News" || sheet === "Posts") && (
            <Link
              href={base + "?view=story"}
              className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted"
            >
              {t(
                "Черновики и история первых выпусков «АВЕНТЫ»",
                "Early Aventa drafts and history",
                "阿文塔早期草稿与历史",
              )}
              <ChevronRight className="size-4" />
            </Link>
          )}
        </>
      )}
      {packet && (
        <section className={panel}>
          <h2 className="font-semibold">
            {t("Предпросмотр публикации", "Publication preview", "发布预览")}
          </h2>
          <p>
            {t("Добавлено", "Added", "新增")} {packet.added} ·{" "}
            {t("Изменено", "Changed", "更改")} {packet.updated} ·{" "}
            {t("Без изменений", "Unchanged", "未更改")} {packet.unchanged}
          </p>
          <p>
            {t("Дата начала", "Starts", "开始")} ·{" "}
            {calendarLabel(
              courseDate(initial.origin, packet.effectiveDay),
              locale,
            )}{" "}
            · {t("Затронутые дни", "Affected days", "涉及天数")}{" "}
            {packet.affectedDays.join(", ")}
          </p>
          <p>
            {t(
              "Выдано заданий за выбранный период",
              "Assignments issued for this period",
              "本时段已布置的作业",
            )}{" "}
            · {packet.works.length}.{" "}
            {t(
              "После публикации материалы обновятся у студентов, которые ещё не сдали работу.",
              "Publishing updates the materials for students who have yet to submit.",
              "发布后，尚未提交作业的学生将看到更新后的资料。",
            )}
          </p>
          <label className="block">
            {t("Группа и вариант", "Group and variant", "班级和版本")}
            <select
              value={recipient}
              className={input}
              onChange={(e) => chooseRecipient(Number(e.target.value))}
            >
              {packet.previews.map((v, i) => (
                <option key={i} value={i}>
                  {initial.groups.find((g) => g.id === v.group)?.name} ·{" "}
                  {String(v.variant).padStart(3, "0")}
                </option>
              ))}
            </select>
          </label>
          <div className="max-h-96 overflow-auto space-y-3">
            {packet.previews[recipient]?.items.map((i) => (
              <article key={i.sheet + i.id} className="border-b py-2">
                <strong>
                  {i.sheet} · {i.id}
                </strong>
                <p className="whitespace-pre-wrap break-words">{i.text}</p>
              </article>
            ))}
          </div>
          <p>
            {t("Подтвердить до", "Confirm by", "确认截止")}{" "}
            {new Date(packet.expiresAt).toLocaleString(locale, {
              timeZone: "Europe/Moscow",
            })}{" "}
            {t("МСК", "MSK", "莫斯科时间")}
          </p>
          <div className="flex gap-3">
            <Button disabled={busy} onClick={() => act("publish")}>
              {t("Опубликовать", "Publish", "发布")}
            </Button>
            <Button
              disabled={busy}
              variant="outline"
              onClick={() => act("cancel")}
            >
              {t("Отменить", "Cancel", "取消")}
            </Button>
          </div>
        </section>
      )}
      {ready && error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {ready &&
        !packet &&
        !done &&
        !version &&
        result &&
        (result.version ? (
          <section className={panel}>
            <h2 role="status">
              {t(
                "Версия сохранена без публикации и выдачи заданий.",
                "Version saved without publishing or assigning tasks.",
                "版本已保存，未发布或布置作业。",
              )}
            </h2>
            {Object.entries(result.idMap ?? {}).map(([s, m]) =>
              Object.entries(m).map(([a, b]) => (
                <p key={s + a}>
                  {s} · {a} → {b}
                </p>
              )),
            )}
            <a
              href="?section=materials"
              className="inline-flex min-h-9 items-center rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted"
              onClick={(e) => {
                e.preventDefault();
                location.reload();
              }}
            >
              {t(
                "Открыть сохранённую версию",
                "Open saved version",
                "打开已保存的版本",
              )}
            </a>
          </section>
        ) : result.errors.length ? (
          <ul className={panel} role="alert">
            {result.errors.some(
              (e) => e.sheet === "References" && e.code === "READ_ONLY",
            ) && (
              <li className="font-medium">
                {t(
                  "Справочник отличается от данных группы. Скачайте свежий файл и сохраните строки References без правок. Политиков редактирует администратор на листе Politicians.",
                  "References differ from group data. Download a fresh file and keep References intact. Administrators edit politicians on the Politicians sheet.",
                  "参考表与班级数据不同。请下载最新文件并保留 References 原样。政治人物由管理员在 Politicians 工作表中编辑。",
                )}
              </li>
            )}
            {result.errors.map((err, i) => (
              <li key={i}>
                {err.sheet} · {err.row} · {err.column} — {err.message}
              </li>
            ))}
          </ul>
        ) : references ? (
          <p className={panel} role="status">
            {t(
              "Справочник совпадает. Проверено строк",
              "References match. Rows checked",
              "参考表一致。已核对行数",
            )}{" "}
            · {result.unchanged}
          </p>
        ) : (
          <section className={panel}>
            <p role="status">
              {t("Добавлено", "Added", "新增")} {result.added} ·{" "}
              {t("Изменено", "Changed", "更改")} {result.updated} ·{" "}
              {t("Без изменений", "Unchanged", "未更改")} {result.unchanged}
            </p>
            {!!result.diff.length && (
              <>
                <div className="max-h-96 overflow-auto space-y-3">
                  {result.diff.map((d, i) => (
                    <div key={i} className="border-b pb-3 break-words">
                      <strong className="text-sm">
                        {d.sheet} · {d.id} · {fieldLabel(d.column, t)} (
                        {d.column})
                      </strong>
                      <div className="grid grid-cols-2 gap-4 whitespace-pre-wrap">
                        <del className="text-muted-foreground">
                          {d.before || empty}
                        </del>
                        <span>
                          {d.after || t("Поле очищено", "Cleared", "已清空")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                {result.samples?.map((v, i) => (
                  <p key={i}>
                    {t("Вариант", "Variant", "版本")} {v.variant} · {v.id} ·{" "}
                    {v.field} — {v.text}
                  </p>
                ))}
              </>
            )}
          </section>
        ))}
      {ready &&
        !packet &&
        !done &&
        (version || (!!result?.diff?.length && !result.errors?.length)) && (
          <fieldset className={panel} disabled={busy}>
            <legend className="font-semibold">
              {t(
                materials
                  ? "Группы и дата для публикации"
                  : "Группы и дата для сохранения версии",
                "Publication groups and date",
                "发布班级和日期",
              )}
            </legend>
            {initial.groups.map((g) => (
              <label className="flex items-center gap-2" key={g.id}>
                <input
                  type="checkbox"
                  disabled={version.startsWith("restore/")}
                  checked={targets.includes(g.id)}
                  onChange={(e) => {
                    id.current = "";
                    target(
                      e.target.checked
                        ? [...targets, g.id]
                        : targets.filter((k) => k !== g.id),
                    );
                  }}
                />
                {g.name}
              </label>
            ))}
            <label className="block">
              {t("Дата начала", "Start date", "开始日期")}
              <CourseDateInput
                className={input + " max-w-xs"}
                origin={initial.origin}
                day={+day}
                min={earliest}
                max={last}
                onDay={(n) => {
                  when(n ? String(n) : "");
                  id.current = "";
                }}
              />
              {targets.length > 1 && (
                <span className="text-sm text-muted-foreground">
                  {t(
                    "Дата указана для выбранной группы. В других группах изменения применятся через столько же дней от начала их курса.",
                    "Other groups use the same offset from the start of their course.",
                    "其他班级采用相同的课程日期偏移量。",
                  )}
                </span>
              )}
            </label>
            {materials && !version && (
              <p className="text-sm">
                {t(
                  "Чтобы опубликовать сразу, откройте предпросмотр и подтвердите публикацию. «Подтвердить импорт» только сохраняет версию для дальнейшей работы.",
                  "To publish now, preview and confirm publication. Confirm import only saves a version for later.",
                  "如需发布，请预览并确认发布。“确认导入”仅保存版本供以后使用。",
                )}
              </p>
            )}
            {(version || materials) && (
              <Button
                disabled={
                  !targets.length ||
                  +day < earliest ||
                  +day > last ||
                  !Number.isInteger(+day)
                }
                onClick={() => (version ? act("validate") : send("validate"))}
              >
                {t(
                  "Предпросмотр публикации",
                  "Preview publication",
                  "发布预览",
                )}
              </Button>
            )}
            {!version && (
              <Button
                variant={materials ? "outline" : "default"}
                disabled={
                  !targets.length ||
                  +day < earliest ||
                  +day > last ||
                  !Number.isInteger(+day)
                }
                onClick={() => send("confirm")}
              >
                {t("Подтвердить импорт", "Confirm import", "确认导入")}
              </Button>
            )}
          </fieldset>
        )}
    </section>
  );
}
