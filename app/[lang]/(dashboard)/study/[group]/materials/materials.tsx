"use client";
import { useState } from "react";
import Link from "next/link";
import { useDictionary } from "@/hooks/use-dictionary";
import { courseDate, calendarLabel } from "@/lib/course-calendar";
import { Button } from "@/components/ui/button";
import { SectionCards } from "./exchange/section-cards";
import { CourseActions } from "./course-actions";
import type { View } from "@/lib/server/course-revision";

const langs = ["ru", "en", "zh"] as const;
const field = "w-full bg-background border rounded-lg p-3 text-sm";
export function Materials({ group, name }: { group: string; name: string }) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "zh" ? zh : locale === "en" ? en : ru;
  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{name}</p>
          <h1 className="mt-1 text-3xl font-bold">
            {t("Материалы курса", "Course materials", "课程资料")}
          </h1>
        </div>
        <Button asChild variant="outline">
          <Link href={"/" + locale + "/study"}>
            {t("Учебные группы", "Study groups", "教学班")}
          </Link>
        </Button>
      </header>
      <CourseActions group={group} />
      <SectionCards group={group} name={name} />
    </section>
  );
}
export function StoryEditor({ initial }: { initial: View }) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "zh" ? zh : locale === "en" ? en : ru;
  const [data, setData] = useState(initial);
  const [index, choose] = useState(0);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [dirty, mark] = useState(false);
  const row = data.rows[index];
  const date = (day: number) =>
    calendarLabel(courseDate(data.origin, day), locale);
  const label = (r: typeof row) =>
    date(r.day) +
    " · " +
    (r.kind === "News"
      ? r[locale].title
      : r[locale].body.slice(0, 55) +
        (r[locale].body.length > 55 ? "…" : "") +
        " · " +
        r.id +
        " · " +
        (r.choice + 1));
  const api = "/api/course-materials?group=" + data.group + "&locale=" + locale;
  const book =
    api +
    "&" +
    new URLSearchParams({
      kind: row.kind,
      id: row.id,
      choice: String(row.choice),
    });
  const changed = data.rows.filter((r) => r.changed);
  const checked = data.status === "checked" && data.batchId;
  const status = {
    draft: t("Черновик", "Draft", "草稿"),
    checked: t("Проверено", "Checked", "已检查"),
    published: t("Опубликовано", "Published", "已发布"),
  };
  async function send(body: Record<string, unknown>, file?: File) {
    fail("");
    wait(true);
    const meta = {
      requestId: crypto.randomUUID(),
      revision: data.revision,
      baseRevision: data.baseRevision,
    };
    try {
      const form = new FormData();
      if (file) {
        form.set("file", file);
        for (const [k, v] of Object.entries(meta)) form.set(k, String(v));
      }
      const res = await fetch(file ? book : api, {
        method: "POST",
        headers: file ? {} : { "Content-Type": "application/json" },
        body: file
          ? form
          : JSON.stringify({ ...meta, group: data.group, ...body }),
      });
      const result = await res.json();
      if (!res.ok) {
        fail(result.error + " · " + result.path);
        return;
      }
      const fresh = await fetch(api, { cache: "no-store" });
      if (!fresh.ok) throw Error();
      setData(await fresh.json());
      mark(false);
    } catch {
      fail(
        t(
          "Не удалось обновить редакцию",
          "Could not update revision",
          "无法更新版本",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <main className="mx-auto max-w-6xl pb-12 space-y-6">
      <Link
        className="inline-flex items-center rounded-lg border px-3 py-2 text-sm hover:bg-muted"
        href={"/" + locale + "/study/" + data.group + "/materials"}
      >
        {t("Материалы курса", "Course materials", "课程资料")}
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            {t(
              "История сюжета «АВЕНТА»",
              "Aventa story history",
              "阿文塔专题历史",
            )}
          </h1>
          <p className="mt-2 text-muted-foreground">{data.name}</p>
        </div>
        <p role="status" className="rounded-full px-4 py-2 bg-muted text-sm">
          {status[data.status as keyof typeof status]}
        </p>
      </header>
      <div className="flex flex-wrap gap-3">
        {(["News", "Posts"] as const).map((kind) => (
          <Button key={kind} variant="outline" asChild>
            <Link
              href={
                "/" +
                locale +
                "/study/" +
                data.group +
                "/materials/exchange?section=" +
                kind
              }
            >
              {kind === "News"
                ? t("Все новости", "All news", "全部新闻")
                : t("Все записи блогов", "All posts", "全部帖子")}
            </Link>
          </Button>
        ))}
      </div>
      <section className="rounded-2xl border bg-card p-5 space-y-4">
        <h2 className="font-semibold">
          {t(
            "Первые выпуски и черновики",
            "Early releases and drafts",
            "早期发布与草稿",
          )}
        </h2>
        <p className="text-sm text-muted-foreground">
          {data.rows.some((r) => r.editable)
            ? t(
                "Здесь сохранены только первые выпуски сюжета. Выберите выпуск, исправьте текст на трёх языках и сохраните черновик. Уже открытые выпуски доступны для чтения.",
                "Choose an item, edit its three translations and save a draft. Released items are read-only.",
                "选择内容，修改三种语言的文本并保存草稿。已发布内容为只读。",
              )
            : t(
                "Все выпуски этого сюжета уже открыты группе и доступны только для чтения. Чтобы изменить будущую публикацию, откройте все новости или записи блогов.",
                "All early releases are read-only. Open all news or posts to edit upcoming releases.",
                "早期内容已全部公开，仅供阅读。请打开全部新闻或帖子编辑未来的内容。",
              )}
        </p>
        <label className="block font-medium">
          {t("Публикация", "Publication", "发布内容")}
          <select
            className={field + " mt-2"}
            disabled={busy}
            value={index}
            onChange={(e) => {
              choose(Number(e.target.value));
              fail("");
              mark(false);
            }}
          >
            {data.rows.map((r, i) => (
              <option key={i} value={i}>
                {label(r)}
                {r.changed ? " *" : ""}
              </option>
            ))}
          </select>
        </label>
        <form
          key={index + "-" + data.revision + "-" + data.baseRevision}
          className="space-y-4"
          onChange={() => mark(true)}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const content = Object.fromEntries(
              langs.map((l) => [
                l,
                {
                  body: f.get("body_" + l),
                  ...(row.kind === "News"
                    ? { title: f.get("title_" + l) }
                    : {}),
                },
              ]),
            );
            void send({
              action: "save",
              row: {
                id: row.id,
                choice: row.choice,
                kind: row.kind,
                ...content,
              },
            });
          }}
        >
          <p className="text-sm text-muted-foreground">
            {row.kind === "News"
              ? t("Новость", "News", "新闻")
              : t("Публикация в блоге", "Post", "帖子")}{" "}
            · {t("День", "Day", "天")} {row.day} · {date(row.day)}
            <span className="mt-1 block break-words font-medium text-foreground">
              {row.kind === "News" ? row[locale].title : row[locale].body}
            </span>
          </p>
          {langs.map((l) => (
            <fieldset className="space-y-2" key={l} disabled={busy}>
              <legend className="font-semibold">
                {{ ru: "Русский", en: "English", zh: "中文" }[l]}
              </legend>
              {row.kind === "News" && (
                <textarea
                  rows={2}
                  aria-label={t("Заголовок", "Title", "标题") + " " + l}
                  className={field}
                  name={"title_" + l}
                  maxLength={32000}
                  required
                  defaultValue={row[l].title}
                  readOnly={!row.editable}
                />
              )}
              <textarea
                className={field}
                rows={4}
                aria-label={t("Текст", "Text", "内容") + " " + l}
                name={"body_" + l}
                maxLength={32000}
                required
                defaultValue={row[l].body}
                readOnly={!row.editable}
              />
            </fieldset>
          ))}
          {row.editable ? (
            <div className="flex items-center gap-4 flex-wrap">
              <Button disabled={busy || !dirty} type="submit">
                {t("Сохранить черновик", "Save draft", "保存草稿")}
              </Button>
              <a
                className="inline-flex items-center rounded-lg border px-3 py-2 text-sm hover:bg-muted"
                href={book}
              >
                {t(
                  "Скачать строку XLSX",
                  "Download XLSX row",
                  "下载 XLSX 数据行",
                )}
              </a>
              <label className="text-sm">
                {t(
                  "Загрузить строку XLSX",
                  "Upload XLSX row",
                  "上传 XLSX 数据行",
                )}
                <input
                  className="block max-w-64"
                  type="file"
                  disabled={busy}
                  accept=".xlsx"
                  onChange={(e) => {
                    e.stopPropagation();
                    const file = e.target.files?.[0];
                    if (file) void send({}, file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">
              {row.day <= data.day
                ? t(
                    "Материал уже открыт группе.",
                    "Already released to this group.",
                    "该班级已可查看。",
                  )
                : t("Только для чтения", "Read only", "只读")}
            </p>
          )}
        </form>
      </section>
      {error && (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      )}
      {!!changed.length && (
        <section className="rounded-2xl bg-card border p-5 space-y-3">
          <h2 className="font-semibold">{t("Изменения", "Changes", "更改")}</h2>
          {changed.map((r) => (
            <p key={r.id + r.choice}>{label(r)}</p>
          ))}
          <p>
            {data.name} · {t("С", "From", "生效日")} {date(data.effectiveDay)}
          </p>
          {checked ? (
            <Button
              disabled={busy || dirty}
              onClick={() =>
                send({
                  action: "publish",
                  batchId: data.batchId,
                  digest: data.digest,
                })
              }
            >
              {t("Опубликовать", "Publish", "发布")}
            </Button>
          ) : (
            <Button
              disabled={busy || dirty}
              onClick={() => send({ action: "check" })}
            >
              {t("Проверить", "Check", "检查")}
            </Button>
          )}
        </section>
      )}
      {data.history.length > 1 && (
        <details className="rounded-xl border p-4">
          <summary>
            {t("Предыдущие редакции", "Previous revisions", "以前的版本")}
          </summary>
          {data.history.slice(1).map((x) => (
            <Button
              key={x.id}
              disabled={busy || dirty}
              variant="outline"
              className="m-2"
              onClick={() => send({ action: "restore", source: x.id })}
            >
              {t("Восстановить в черновике", "Restore as draft", "恢复为草稿")}{" "}
              ·{" "}
              {x.day
                ? date(x.day)
                : t("Исходная редакция", "Original", "原始版本")}
            </Button>
          ))}
        </details>
      )}
    </main>
  );
}
