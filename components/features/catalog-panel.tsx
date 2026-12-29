"use client";
import { registryLabel } from "@/lib/registry-label";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Archive,
  FileSpreadsheet,
  Images,
  Search,
  ChevronRight,
} from "lucide-react";
import { useDictionary } from "@/hooks/use-dictionary";

function Thumbnail({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const img = ref.current;
    if (!img) return;
    const url = URL.createObjectURL(file);
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <span className="flex items-center gap-2 break-all">
      <Image
        ref={ref}
        unoptimized
        width={68}
        height={60}
        src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
        alt=""
        className="rounded object-contain h-16 w-16"
      />
      {file.name}
    </span>
  );
}
const api = "/api/admin/catalog";
type Item = {
  name: string;
  title: string;
  group: string;
  picture?: string;
  count: number;
  archived: boolean;
  canAdd: boolean;
  help?: string;
  needsMigration?: boolean;
  locked: string[];
  fields: string[];
};
type Report = {
  count: number;
  digest: string;
  images: number;
  counts: Record<string, number>;
  diff: {
    sheet: string;
    id: string;
    number: number;
    fields: { key: string; before: string; after: string; upload?: string }[];
  }[];
};
const link =
  "inline-flex items-center justify-center gap-2 font-medium rounded-lg text-sm min-h-10 px-4";
export function CatalogPanel({ onChange }: { onChange: () => void }) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "ru" ? ru : locale === "en" ? en : zh;
  const [data, setData] = useState<{
    installed: boolean;
    additions: boolean;
    items: Item[];
  }>();
  const [adding, setAdding] = useState(false);
  const [selected, select] = useState("all"),
    [search, filter] = useState(""),
    [error, warn] = useState(""),
    [notice, say] = useState("");
  const [page, go] = useState(0);
  const [busy, wait] = useState(false),
    [report, preview] = useState<Report>(),
    [file, pick] = useState<File>(),
    [images, attach] = useState<File[]>([]);
  const top = useRef<HTMLDivElement>(null),
    form = useRef<HTMLFormElement>(null);
  const failure = t(
    "Не удалось открыть каталог.",
    "Could not open the catalogue.",
    "无法打开目录。",
  );
  useEffect(() => {
    let live = true;
    fetch(api + "?locale=" + locale, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        if (live) setData(data);
      })
      .catch(() => {
        if (live) warn(failure);
      });
    return () => {
      live = false;
    };
  }, [failure, locale]);
  const reset = () => {
    preview(undefined);
    go(0);
    warn("");
    say("");
  };
  function clear() {
    reset();
    form.current?.reset();
    pick(undefined);
    attach([]);
  }
  function choose(s: string) {
    if (s !== selected) {
      clear();
      setAdding(false);
      select(s);
    }
    top.current?.scrollIntoView({ block: "start" });
  }
  async function send(apply: boolean) {
    if (!file || busy || (apply && !report)) return;
    warn("");
    say("");
    wait(true);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("mode", adding ? "add" : "update");
      body.set("action", apply ? "apply" : "preview");
      if (apply) body.set("digest", report!.digest);
      for (const image of images) body.append("images", image);
      const r = await fetch(
        api + "?section=" + selected + "&locale=" + locale,
        {
          method: "POST",
          body,
        },
      );
      const result = await r.json();
      if (!r.ok) {
        preview(undefined);
        warn(result.error || failure);
        return;
      }
      if (apply) {
        clear();
        say(
          (adding
            ? t("Добавлено строк — ", "Rows added — ", "已添加行数 — ")
            : t("Обновлено строк — ", "Rows updated — ", "已更新行数 — ")) +
            result.count +
            ". " +
            t(
              "Для следующих изменений скачайте свежую книгу.",
              "Download a fresh workbook before editing again.",
              "再次编辑前请下载最新工作簿。",
            ),
        );
        onChange();
        if (adding) {
          const summary = await fetch(api + "?locale=" + locale, {
            cache: "no-store",
          }).catch(() => null);
          if (summary?.ok) {
            const latest = await summary.json();
            setData(latest);
            if (!latest.items.find((v: Item) => v.name === selected)?.canAdd)
              setAdding(false);
          }
        }
      } else {
        go(0);
        preview(result);
      }
    } catch {
      warn(failure);
    } finally {
      wait(false);
    }
  }
  if (!data)
    return (
      <p role="status">
        {error || t("Подсчитываем строки…", "Counting rows…", "正在统计行数…")}
      </p>
    );
  const pageSize = 50;
  const items = data.items,
    active = items.find((v) => v.name === selected);
  const related =
    selected === "Coverage"
      ? "Events"
      : selected === "Press"
        ? "News"
        : undefined;
  const live = items.filter((i) => !i.archived);
  const rows = live.reduce((sum, i) => sum + i.count, 0);
  const all = t(
    "Все действующие разделы",
    "All current sections",
    "所有当前栏目",
  );
  const visible = items.filter((i) =>
    (
      registryLabel(i.title, locale) +
      " " +
      registryLabel(i.group, locale) +
      " " +
      i.name
    )
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <div className="space-y-5 scroll-mt-20" ref={top}>
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold">
          {t(
            "Обмен данными Катариума",
            "Catarium data exchange",
            "卡塔里乌姆数据交换",
          )}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t(
            "Выберите раздел для добавления или обновления записей. Общая книга позволяет обновить несколько разделов сразу.",
            "Choose a section to add or update records. Use the full workbook to update several sections.",
            "选择栏目以新增或更新记录。使用完整工作簿可更新多个栏目。",
          )}
        </p>
      </header>
      {!data.installed && (
        <p role="alert" className="text-destructive">
          {t(
            "Для загрузки требуется миграция базы 030_catalog.",
            "Database migration 030_catalog is required for uploads.",
            "上传需要迁移 030_catalog。",
          )}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 space-y-4 min-w-0">
          <h3 className="font-semibold">
            {t("1. Скачать данные", "1. Export data", "1. 导出数据")}
          </h3>
          <label className="block space-y-1 text-sm">
            <span>
              {t(
                "Раздел для скачивания и загрузки",
                "Export and import section",
                "导出和导入栏目",
              )}
            </span>
            <select
              disabled={busy}
              value={selected}
              onChange={(e) => choose(e.target.value)}
              className="w-full rounded-lg border p-2 bg-background"
            >
              <option value="all">
                {all} · {live.length}
              </option>
              {[...new Set(items.map((i) => i.group))].map((g) => (
                <optgroup label={registryLabel(g, locale)} key={g}>
                  {items
                    .filter((i) => i.group === g)
                    .map((i) => (
                      <option key={i.name} value={i.name}>
                        {registryLabel(i.title, locale)} · {i.count}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          {active && (
            <div className="space-y-2">
              {active.canAdd && data.additions && !active.needsMigration ? (
                <div
                  role="group"
                  aria-label={t("Действие", "Action", "操作")}
                  className="grid gap-2 sm:grid-cols-2"
                >
                  {[false, true].map((add) => (
                    <Button
                      key={String(add)}
                      type="button"
                      aria-pressed={adding === add}
                      variant={adding === add ? "default" : "outline"}
                      disabled={busy}
                      className="h-auto min-h-10 whitespace-normal"
                      onClick={() => {
                        if (adding !== add) {
                          clear();
                          setAdding(add);
                        }
                      }}
                    >
                      {add
                        ? t("Добавить новые", "Add new", "新增记录")
                        : t(
                            "Обновить существующие",
                            "Update existing",
                            "更新现有记录",
                          )}
                    </Button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {active.needsMigration
                    ? t(
                        "Для добавления нужна миграция 033_catalog_extensions.",
                        "Run 033_catalog_extensions to enable additions.",
                        "需要迁移 033_catalog_extensions。",
                      )
                    : active.canAdd
                      ? t(
                          "Для добавления требуется миграция 032_catalog_add.",
                          "Run 032_catalog_add to enable additions.",
                          "需要迁移 032_catalog_add。",
                        )
                      : active.name.startsWith("OldNews")
                        ? t(
                            "Новые статьи добавляются в конце архива. Выберите его последнюю часть.",
                            "Choose the final archive part to append articles.",
                            "请在档案最后一部分添加文章。",
                          )
                        : t(
                            "Здесь обновляются фиксированные поля и записи. Для новых публикаций выберите новости, рынок труда или соцсети.",
                            "This section has fixed entries. Add publications under News, LaborNews or Posts.",
                            "此栏目有固定记录。请在新闻、劳动力市场或社交栏目新增文章。",
                          )}
                </p>
              )}
            </div>
          )}
          <div className="rounded-lg bg-muted p-3 space-y-1 text-sm">
            <p className="font-medium">
              {active?.name ??
                t("Листов с данными — ", "Sheets — ", "数据表 — ") +
                  live.length}{" "}
              · {t("строк", "rows", "行")}{" "}
              {(active?.count ?? rows).toLocaleString(locale)}
            </p>
            {active ? (
              <>
                {adding ? (
                  <p>
                    {t(
                      "В шаблоне заполните только лист ",
                      "Fill in only the sheet ",
                      "请仅填写工作表 ",
                    )}
                    <strong>{active.name}</strong>
                    {t(
                      " со второй строки. Пример не загружается. Существующие записи сохраняются.",
                      " starting at row 2. The example is skipped. Existing rows are retained.",
                      "，从第二行开始。示例不会导入，原有记录保留。",
                    )}
                  </p>
                ) : (
                  <p className="break-words">
                    {t(
                      "Не меняйте поля ",
                      "Keep these columns unchanged ",
                      "请勿更改 ",
                    )}
                    {active.locked.join(", ")}
                  </p>
                )}
                {adding && active.help && <p className="mt-2">{active.help}</p>}
                {active.name === "Politicians" && (
                  <p>
                    {!adding &&
                      t(
                        "Найдите строку по uuid — это id политика в справочнике группы. Имя меняется в name. Пропуск строки сохраняет анкету. ",
                        "Match uuid to the politician’s id in the group references. Edit name to rename them. Omitted records are kept. ",
                        "按 uuid 查找对应班级参考表 id 的政治人物。可修改 name。省略的记录会保留。",
                      )}
                    {t(
                      "После публикации обновятся данные и ответы для проверки всех ещё не сданных работ. Сданные работы сохранят прежние данные и оценки.",
                      "Publishing updates the data and answer keys for work each student has yet to submit. Submitted work keeps its previous data and grade.",
                      "发布后，尚未提交的作业将更新数据和参考答案。已提交作业保留原有数据和成绩。",
                    )}
                  </p>
                )}
                {adding && related && !file && (
                  <Button
                    type="button"
                    variant="link"
                    className="p-0"
                    disabled={busy}
                    onClick={() => {
                      choose(related);
                      setAdding(true);
                    }}
                  >
                    {related === "Events"
                      ? t(
                          "Добавить событие в Events",
                          "Add an event in Events",
                          "在 Events 中新增事件",
                        )
                      : t(
                          "Добавить новость в News",
                          "Add an article in News",
                          "在 News 中新增新闻",
                        )}
                  </Button>
                )}
                {active.picture && (
                  <p>
                    {t("Колонка изображения", "Image column", "图片列")}{" "}
                    <strong>{active.picture}</strong>
                  </p>
                )}
              </>
            ) : (
              <p>
                {t(
                  "Сохраните лист Meta, серые колонки и заголовки. Редактируйте поля с зелёными заголовками.",
                  "Keep Meta, grey columns and headers. Edit fields with green headers.",
                  "保留 Meta、灰色列和标题。可编辑绿色标题下的内容。",
                )}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              className={link + " bg-primary text-primary-foreground"}
              href={
                api +
                "?locale=" +
                locale +
                "&format=xlsx&section=" +
                selected +
                (adding ? "&mode=add" : "")
              }
              download
            >
              <FileSpreadsheet size={17} />
              {adding
                ? t(
                    "Скачать шаблон XLSX",
                    "Download XLSX template",
                    "下载 XLSX 模板",
                  )
                : t("Скачать XLSX", "Download XLSX", "下载 XLSX")}
            </a>
            {!active &&
              data.installed &&
              data.additions &&
              !items.some((i) => i.needsMigration) && (
                <a
                  className={link + " border"}
                  href={api + "?format=templates&locale=" + locale}
                  download
                >
                  <Archive size={17} />
                  {t(
                    "Все шаблоны для добавления · ZIP",
                    "All add templates · ZIP",
                    "所有新增模板 · ZIP",
                  )}
                </a>
              )}
            {data.installed && (
              <a
                className={link + " border"}
                href={api + "?format=zip"}
                download
              >
                <Images size={17} />
                {t("Все картинки · ZIP", "All images · ZIP", "所有图片 · ZIP")}
              </a>
            )}
          </div>
          {data.installed && !active && (
            <div className="text-sm">
              <a
                href={api + "?format=bundle&locale=" + locale}
                className="inline-flex items-center gap-2 underline underline-offset-4"
                download
              >
                <Archive size={17} />
                {t(
                  "Скачать всё одним ZIP",
                  "Download everything as ZIP",
                  "下载全部 ZIP",
                )}
              </a>
              <p className="text-muted-foreground">
                {t(
                  "Внутри — общая книга, архивные книги и все картинки. Для загрузки распакуйте ZIP и выберите нужный XLSX.",
                  "Includes the current workbook, archives and images. Unzip and upload the selected XLSX.",
                  "包含当前工作簿、历史档案及图片。解压后上传选择的 XLSX。",
                )}
              </p>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            {active?.archived
              ? t(
                  "Архив хранится отдельно. Его обновление не затрагивает учебную ленту.",
                  "Archive updates do not affect the semester feed.",
                  "档案更新不会影响学期动态。",
                )
              : t(
                  "После публикации обновятся данные и ответы для проверки всех ещё не сданных работ. Сданные работы сохранят прежние данные и оценки.",
                  "Publishing updates the data and answer keys for work each student has yet to submit. Submitted work keeps its previous data and grade.",
                  "发布后，尚未提交的作业将更新数据和参考答案。已提交作业保留原有数据和成绩。",
                )}
          </p>
        </section>
        <form
          ref={form}
          onSubmit={(e) => {
            e.preventDefault();
            void send(false);
          }}
          className="rounded-xl border bg-card p-5 space-y-4 min-w-0"
        >
          <h3 className="font-semibold">
            {adding
              ? t(
                  "2. Добавить новые записи",
                  "2. Add new records",
                  "2. 新增记录",
                )
              : t("2. Загрузить изменения", "2. Import changes", "2. 导入更改")}
          </h3>
          {active && (
            <div className="rounded-lg bg-muted p-3 text-sm space-y-1">
              <p className="font-medium">
                {registryLabel(active.title, locale)} · {active.name}
              </p>
              {adding
                ? t(
                    "Только добавление. Для новой строки используйте шаблон этого раздела.",
                    "Append only. Use the template for this section.",
                    "只能新增。请使用该栏目的模板。",
                  )
                : t(
                    "Обновятся только строки этого раздела с известными ключами. Пропущенные строки сохранятся.",
                    "Only known keys in this section will be updated. Omitted rows are retained.",
                    "仅更新本栏目中已有编号的记录。未包含的记录将被保留。",
                  )}
              {!adding && !active.archived && (
                <p>
                  {t(
                    "Можно загрузить общую книгу. Остальные листы будут пропущены.",
                    "You can upload the full workbook. Other sheets will be skipped.",
                    "也可上传完整工作簿。其他工作表将被跳过。",
                  )}
                </p>
              )}
            </div>
          )}
          <label className="block space-y-1 text-sm">
            {t(
              "Заполненная книга Excel (.xlsx)",
              "Edited Excel workbook (.xlsx)",
              "已编辑的 Excel 表格 (.xlsx)",
            )}
            <Input
              disabled={busy}
              type="file"
              name="file"
              accept=".xlsx"
              onChange={(e) => {
                reset();
                pick(e.target.files?.[0]);
              }}
            />
          </label>
          {(!active || active.picture) && (
            <label className="block space-y-1 text-sm">
              {t(
                "Картинки к книге · JPG, PNG, WebP",
                "Images · JPG, PNG, WebP",
                "图片 · JPG, PNG, WebP",
              )}
              <Input
                disabled={busy}
                type="file"
                name="images"
                multiple
                accept=".png,.jpg,.jpeg,.webp"
                onChange={(e) => {
                  reset();
                  attach(Array.from(e.target.files ?? []));
                }}
              />
              <span className="block text-muted-foreground">
                {t(
                  "Укажите имя файла с расширением в колонке ",
                  "Enter the file name including its extension in ",
                  "在以下列填写带扩展名的文件名 ",
                )}
                <strong>
                  {active?.picture ?? "image, avatar_path, logo_url, image_url"}
                </strong>
                .{" "}
                {t(
                  "До 50 файлов по 5 МиБ.",
                  "Up to 50 files, 5 MiB each.",
                  "最多 50 张，每张 5 MiB。",
                )}
              </span>
            </label>
          )}
          <p className="text-sm text-muted-foreground">
            {t(
              "Всего до 10 МиБ. Сохраните лист Meta и заголовки. Используйте значения без формул.",
              "10 MiB total. Keep Meta and the headers intact. Values only, no formulas.",
              "合计最多 10 MiB。请保留 Meta 和标题，不使用公式。",
            )}
          </p>
          <Button disabled={!file || busy || !data.installed} type="submit">
            {busy
              ? t("Обработка…", "Working…", "处理中…")
              : t("Проверить изменения", "Check changes", "检查更改")}
          </Button>
        </form>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 p-4 text-destructive break-words"
        >
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg bg-muted p-4">
          {notice}
          {adding && active && (
            <a
              className="ml-2 underline underline-offset-4"
              download
              href={
                api + "?locale=" + locale + "&format=xlsx&section=" + selected
              }
            >
              {t(
                "Скачать раздел с новыми записями",
                "Download updated section",
                "下载新增记录后的栏目",
              )}
            </a>
          )}
        </p>
      )}
      {report && (
        <section className="space-y-3 rounded-xl border p-5">
          <h3 className="font-semibold" role="status">
            {report.count
              ? (adding
                  ? t(
                      "Будет добавлено строк — ",
                      "Rows to add — ",
                      "将新增行数 — ",
                    )
                  : t("Изменено строк — ", "Changed rows — ", "更改行数 — ")) +
                report.count
              : t("Изменений нет", "No changes", "没有更改")}
          </h3>
          {report.count > 0 && (
            <>
              <p className="text-sm">
                {Object.entries(report.counts)
                  .map(([k, v]) => k + " · " + v)
                  .join(", ")}
              </p>
              {report.count > pageSize && (
                <div className="flex items-center gap-3 text-sm">
                  <Button
                    disabled={busy || !page}
                    size="sm"
                    variant="outline"
                    onClick={() => go(page - 1)}
                  >
                    {t("Назад", "Previous", "上一页")}
                  </Button>
                  {page * pageSize + 1}–
                  {Math.min(report.count, (page + 1) * pageSize)} /{" "}
                  {report.count}
                  <Button
                    disabled={busy || (page + 1) * pageSize >= report.count}
                    size="sm"
                    variant="outline"
                    onClick={() => go(page + 1)}
                  >
                    {t("Далее", "Next", "下一页")}
                  </Button>
                </div>
              )}
              <div className="max-h-80 overflow-auto">
                <table className="w-full table-fixed text-sm text-left [overflow-wrap:anywhere]">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      {[
                        t("Лист и строка", "Sheet and row", "表和行"),
                        t("Поле", "Column", "列"),
                        t("Было", "Before", "之前"),
                        t("Станет", "After", "之后"),
                      ].map((h) => (
                        <th key={h} className="p-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.diff
                      .slice(page * pageSize, (page + 1) * pageSize)
                      .map((row) =>
                        row.fields.map((f) => (
                          <tr
                            className="border-b align-top"
                            key={row.sheet + row.number + f.key}
                          >
                            {[
                              row.sheet +
                                " · " +
                                row.number +
                                (adding ? "\n" + row.id : ""),
                              f.key,
                              f.before || "—",
                              f.after || "—",
                            ].map((v, i) => (
                              <td className="p-2 whitespace-pre-line" key={i}>
                                {i === 3 &&
                                f.upload &&
                                images.some(
                                  (file) => file.name === f.upload,
                                ) ? (
                                  <Thumbnail
                                    file={
                                      images.find(
                                        (file) => file.name === f.upload,
                                      )!
                                    }
                                  />
                                ) : (
                                  v
                                )}
                              </td>
                            ))}
                          </tr>
                        )),
                      )}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy} onClick={() => void send(true)}>
                  {adding
                    ? t("Добавить записи", "Add records", "添加记录")
                    : t("Применить изменения", "Apply changes", "应用更改")}
                </Button>
                <Button variant="outline" disabled={busy} onClick={clear}>
                  {t("Отменить", "Cancel", "取消")}
                </Button>
              </div>
            </>
          )}
        </section>
      )}
      <section className="space-y-3">
        <h3 className="font-semibold text-lg">
          {t("Все разделы", "All sections", "所有栏目")}
        </h3>
        <label className="flex items-center gap-2">
          <Search size={17} />
          <Input
            type="search"
            value={search}
            onChange={(e) => filter(e.target.value)}
            placeholder={t(
              "Поиск по разделу или листу",
              "Find section or sheet",
              "搜索栏目或工作表",
            )}
          />
        </label>
        {!visible.length && (
          <p>{t("Раздел не найден", "No matches", "没有匹配项")}</p>
        )}
        {[...new Set(visible.map((i) => i.group))].map((g) => (
          <div key={g} className="rounded-lg border overflow-hidden">
            <h4 className="bg-muted px-4 py-2 text-sm font-medium">
              {registryLabel(g, locale)}
            </h4>
            {visible
              .filter((i) => i.group === g)
              .map((i) => (
                <button
                  key={i.name}
                  type="button"
                  onClick={() => choose(i.name)}
                  disabled={busy}
                  className="w-full hover:bg-muted/60 text-left flex gap-3 items-center px-4 py-2 border-t text-sm"
                  aria-pressed={i.name === selected}
                >
                  <span className="flex-1">
                    {registryLabel(i.title, locale)}
                    <span className="block text-xs text-muted-foreground">
                      {i.name}
                    </span>
                  </span>
                  {i.canAdd && data.additions && !i.needsMigration && (
                    <span className="hidden sm:block text-xs text-muted-foreground">
                      {t(
                        "Добавление и обновление",
                        "Add and update",
                        "新增和更新",
                      )}
                    </span>
                  )}
                  {i.picture && <Images aria-label={i.picture} size={16} />}
                  <span className="tabular-nums">{i.count}</span>
                  <ChevronRight size={16} />
                </button>
              ))}
          </div>
        ))}
      </section>
    </div>
  );
}
