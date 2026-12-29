"use client";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useDictionary } from "@/hooks/use-dictionary";
import { calendarLabel, courseDate } from "@/lib/course-calendar";
import type {
  Copy,
  Definition,
  Rules,
  Version,
} from "@/lib/server/scenario-rules";
import type { Library } from "@/lib/server/scenario-templates";
import type { ScenarioPreview } from "@/lib/server/scenario-preview";
import { CourseDateInput } from "./course-date-input";
import { GroupImpact, LaunchGroup, type EventGroup } from "./crisis-panel";

const input = "w-full rounded-md border bg-background px-3 py-2 text-sm";
const languages = ["ru", "en", "zh"] as const;
const blank = (): Copy => ({
  ru: { title: "", body: "" },
  en: { title: "", body: "" },
  zh: { title: "", body: "" },
});
type Props = { group: EventGroup; disabled: boolean };
type Mode = "create" | "edit" | "copy" | "short";
function labels(locale: string) {
  return (ru: string, en: string, zh: string) =>
    locale === "zh" ? zh : locale === "en" ? en : ru;
}
function Editor({
  source,
  mode,
  library,
  save,
  cancel,
}: {
  source: Version;
  mode: Mode;
  library: Library;
  save: (d: Definition) => void;
  cancel: () => void;
}) {
  const { locale } = useDictionary(),
    t = labels(locale);
  const short = mode === "short";
  const remaining = library.last - library.day + 1;
  const [rules, setRules] = useState<Rules>(
    mode === "create"
      ? {
          name: "",
          duration: 1,
          companyIds: "all",
          employment: ["regular"],
          hide: { mode: "none" },
          payDeltaPct: 0,
        }
      : short
        ? {
            ...source.rules,
            name: t("Короткий кризис", "Short crisis", "短期危机"),
            duration: Math.min(remaining, source.rules.duration),
          }
        : source.rules,
  );
  const [news, setNews] = useState(
    mode !== "create" && !!source.translations.length,
  );
  const [posts, write] = useState<Copy[]>(
    mode === "create" ? [] : source.translations,
  );
  const [index, choose] = useState(0);
  const [lang, language] = useState<(typeof languages)[number]>("ru");
  const focus = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [field, select] = useState<"title" | "body">("body");
  const post = posts[index] ?? blank();
  const hide = rules.hide;
  const patch = (part: Partial<Rules>) => setRules((r) => ({ ...r, ...part }));
  const update = (key: "body" | "title", value: string) => {
    const copy = posts.slice();
    copy[index] = { ...post, [lang]: { ...post[lang], [key]: value } };
    write(copy);
  };
  const days = Math.max(1, Math.min(180, Math.trunc(rules.duration)));
  const fixed =
    mode !== "create" &&
    source.rules.hide.mode === "fixed" &&
    rules.companyIds === "all" &&
    rules.employment.length === 1 &&
    rules.employment[0] === "regular";
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save({
          rules,
          translations: news
            ? Array.from({ length: days }, (_, i) => posts[i] ?? blank())
            : [],
        });
      }}
    >
      {short && (
        <p className="rounded-lg bg-muted p-3">
          {t(
            `Сценарий до конца курса. Часть постоянных вакансий скроется, оплата в остальных снизится на 5%. Новости подготовлены. Проверьте срок и нажмите «Сохранить версию». Затем выберите дату начала, нажмите «Проверить сценарий» и сверьте прогноз. Сохранение не запускает сценарий.`,
            `Copy for days ${library.day}–${library.last}. Some regular jobs will be hidden, with a 5% pay cut on the rest. News is included. Check the duration and save the version. Choose a start date, then preview the scenario. Only Confirm launch affects the group.`,
            `第 ${library.day} 至 ${library.last} 天的副本。部分长期职位隐藏，其余工资降低 5%，包含新闻。核对时长并保存版本，选择开始日期后预览。只有确认启动才会影响班级。`,
          )}
        </p>
      )}
      <section className="space-y-3 rounded-xl border p-4">
        <h4 className="font-semibold">
          {t("1. Срок и оплата", "1. Duration and pay", "1. 时长与薪资")}
        </h4>
        <div className="grid items-end md:grid-cols-[2fr_1fr_1fr] gap-3">
          <label>
            {t("Название сценария", "Scenario name", "情景名称")}
            <input
              required
              className={input}
              maxLength={160}
              value={rules.name}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </label>
          <label>
            {t("Срок в днях", "Duration in days", "天数")}
            <input
              required
              className={input}
              type="number"
              min={1}
              max={180}
              value={rules.duration || ""}
              onChange={(e) => {
                const n = +e.target.value;
                patch({ duration: n });
                if (index >= n) choose(0);
              }}
            />
          </label>
          <label>
            {t("Изменение оплаты, %", "Pay change, %", "薪资变化，%")}
            <input
              required
              className={input}
              type="number"
              min={-99}
              max={100}
              step="0.01"
              defaultValue={rules.payDeltaPct}
              onChange={(e) => patch({ payDeltaPct: +e.target.value })}
            />
          </label>
        </div>
        <p className="text-muted-foreground">
          {t(
            "Введите −5 для снижения на 5%, 5 для повышения или 0, чтобы сохранить оплату.",
            "Use −5 to cut pay by 5%, 5 to raise it or 0 to keep it.",
            "输入 −5 降薪 5%，5 加薪，0 保持原薪资。",
          )}
        </p>
      </section>
      <section className="space-y-3 rounded-xl border p-4">
        <h4 className="font-semibold">
          {t(
            "2. Какие вакансии изменятся",
            "2. Affected jobs",
            "2. 受影响的职位",
          )}
        </h4>
        <div className="grid sm:grid-cols-2 gap-4">
          <fieldset className="space-y-2">
            <legend className="font-medium">
              {t("Работодатели", "Employers", "雇主")}
            </legend>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={rules.companyIds === "all"}
                onChange={(e) =>
                  patch({
                    companyIds: e.target.checked ? "all" : [],
                    ...(hide.mode === "fixed"
                      ? { hide: { mode: "none" } }
                      : {}),
                  })
                }
              />
              {t("Все компании", "All companies", "所有公司")}
            </label>
            {rules.companyIds !== "all" && (
              <div className="max-h-48 overflow-auto space-y-2 border rounded-lg p-3">
                {library.companies.map((co) => (
                  <label key={co.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={rules.companyIds.includes(co.id)}
                      onChange={(e) => {
                        const list =
                          rules.companyIds === "all" ? [] : rules.companyIds;
                        patch({
                          companyIds: e.target.checked
                            ? [...list, co.id]
                            : list.filter((id) => id !== co.id),
                        });
                      }}
                    />
                    {co["label_" + locale]}
                  </label>
                ))}
              </div>
            )}
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="font-medium">
              {t("Тип вакансий", "Employment", "职位类型")}
            </legend>
            {(["regular", "project"] as const).map((kind) => (
              <label className="flex items-center gap-2" key={kind}>
                <input
                  type="checkbox"
                  checked={rules.employment.includes(kind)}
                  onChange={(e) =>
                    patch({
                      employment: e.target.checked
                        ? [...rules.employment, kind]
                        : rules.employment.filter((k) => k !== kind),
                      ...(hide.mode === "fixed"
                        ? { hide: { mode: "none" } }
                        : {}),
                    })
                  }
                />
                {kind === "regular"
                  ? t("Постоянные", "Regular", "长期")
                  : t("Проектные", "Projects", "项目")}
              </label>
            ))}
          </fieldset>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <label>
            {t(
              "Скрыть у каждого работодателя",
              "Hide per employer",
              "每家公司隐藏职位",
            )}
            <select
              className={input}
              value={hide.mode}
              onChange={(e) => {
                const mode = e.target.value as Rules["hide"]["mode"];
                patch({
                  hide:
                    mode === "count"
                      ? { mode, count: 0 }
                      : mode === "percent"
                        ? { mode, percent: 0 }
                        : { mode },
                });
              }}
            >
              <option value="none">{t("Не скрывать", "None", "不隐藏")}</option>
              {fixed && (
                <option value="fixed">
                  {t(
                    "Одну заранее выбранную вакансию",
                    "Same listings as the crisis",
                    "与危机情景相同的职位",
                  )}
                </option>
              )}
              <option value="count">{t("Количество", "Count", "数量")}</option>
              <option value="percent">
                {t("Процент", "Percentage", "百分比")}
              </option>
            </select>
          </label>
          {(hide.mode === "count" || hide.mode === "percent") && (
            <label>
              {hide.mode === "count"
                ? t("Вакансий", "Listings", "职位数量")
                : t("Доля, %", "Share, %", "占比，%")}
              <input
                key={hide.mode}
                className={input}
                required
                type="number"
                min={0}
                max={hide.mode === "percent" ? 100 : undefined}
                step={hide.mode === "count" ? 1 : 0.01}
                defaultValue={hide.mode === "count" ? hide.count : hide.percent}
                onChange={(e) =>
                  patch({
                    hide:
                      hide.mode === "count"
                        ? { mode: "count", count: +e.target.value }
                        : { mode: "percent", percent: +e.target.value },
                  })
                }
              />
            </label>
          )}
        </div>
      </section>
      <section className="rounded-xl border p-4 space-y-3">
        <h4 className="font-semibold">
          {t("3. Новости курса", "3. Course news", "3. 课程新闻")}
        </h4>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={news}
            onChange={(e) => setNews(e.target.checked)}
          />
          {t(
            "Заменять одну фоновую новость в день",
            "Replace one background article each day",
            "每天替换一条背景新闻",
          )}
        </label>
        {news && (
          <div className="rounded-lg border space-y-3 p-3">
            <div className="grid items-end md:grid-cols-3 gap-3">
              <label>
                {t("День сценария", "Scenario day", "情景日")}
                <select
                  className={input}
                  value={index}
                  onChange={(e) => {
                    choose(+e.target.value);
                    focus.current = null;
                  }}
                >
                  {Array.from({ length: days }, (_, i) => (
                    <option key={i} value={i}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("Язык новости", "Article language", "新闻语言")}
                <select
                  className={input}
                  value={lang}
                  onChange={(e) => {
                    language(e.target.value as typeof lang);
                    focus.current = null;
                  }}
                >
                  {languages.map((l) => (
                    <option key={l} value={l}>
                      {l.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("Вставить переменную", "Insert variable", "插入变量")}
                <select
                  className={input}
                  value=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const value = post[lang][field],
                      el = focus.current,
                      at = el?.selectionStart ?? value.length;
                    const variable = "{{" + e.target.value + "}}";
                    update(
                      field,
                      value.slice(0, at) +
                        variable +
                        value.slice(el?.selectionEnd ?? at),
                    );
                    requestAnimationFrame(() => {
                      el?.focus();
                      el?.setSelectionRange(
                        at + variable.length,
                        at + variable.length,
                      );
                    });
                  }}
                >
                  <option value="">
                    {field === "title"
                      ? t("В заголовок", "In headline", "标题")
                      : t("В текст", "In body", "正文")}
                  </option>
                  {library.selectable
                    .filter(
                      (x) =>
                        +x.valid_from <= library.day + index &&
                        +x.valid_to >= library.day + index,
                    )
                    .map((x) => (
                      <option key={x.type + x.id} value={x.type + ":" + x.id}>
                        {x["label_" + locale]} · {x.id}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <label className="block">
              {t("Заголовок", "Headline", "标题")} · {lang.toUpperCase()}
              <input
                className={input}
                value={post[lang].title}
                onFocus={(e) => {
                  focus.current = e.target;
                  select("title");
                }}
                onChange={(e) => update("title", e.target.value)}
              />
            </label>
            <label className="block">
              {t("Текст новости", "Article text", "新闻正文")} ·{" "}
              {lang.toUpperCase()}
              <textarea
                className={input}
                rows={4}
                value={post[lang].body}
                onFocus={(e) => {
                  focus.current = e.target;
                  select("body");
                }}
                onChange={(e) => update("body", e.target.value)}
              />
            </label>
          </div>
        )}
      </section>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button type="button" variant="outline" onClick={cancel}>
          {t("Отмена", "Cancel", "取消")}
        </Button>
        <Button type="submit">
          {t("Сохранить версию", "Save version", "保存版本")}
        </Button>
      </div>
    </form>
  );
}

function Scenarios({
  group,
  disabled,
  library,
  reload,
  short,
}: Props & {
  library: Library;
  reload: () => Promise<unknown>;
  short: boolean;
}) {
  const { locale } = useDictionary(),
    t = labels(locale);
  const [startDay, schedule] = useState(library.day);
  const [replacement, replace] = useState("");
  const [selected, choose] = useState(library.original.versionId);
  const [mode, edit] = useState<Mode | undefined>(short ? "short" : undefined);

  const [forecast, show] = useState<ScenarioPreview>();

  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [message, notify] = useState("");
  const last = useRef({ command: "", id: "" });
  const source =
    library.versions.find((x) => x.versionId === selected) ?? library.original;
  const own = source !== library.original;

  const changed = () => {
    fail("");
    notify("");
    show(undefined);
  };
  async function send(route: string, payload: object) {
    const command = JSON.stringify([route, payload]);
    if (command !== last.current.command)
      last.current = { command, id: crypto.randomUUID() };
    const res = await fetch("/api/scenarios/" + route + "?locale=" + locale, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        route === "preview"
          ? payload
          : { ...payload, requestId: last.current.id },
      ),
    });
    const result = await res.json();
    if (!res.ok) {
      if (res.status === 409) {
        changed();
        await reload();
        if (result.preview) {
          choose(result.preview.versionId);
          schedule(result.preview.starts);
          show(result.preview);
        }
      }
      throw Error(result.error);
    }
    last.current = { id: "", command: "" };
    return result;
  }
  async function run(work: () => Promise<void>) {
    fail("");
    notify("");
    wait(true);
    try {
      await work();
    } catch (e) {
      fail(e instanceof Error ? e.message : t("Ошибка", "Error", "错误"));
    } finally {
      wait(false);
    }
  }
  function startEdit(m: Mode) {
    changed();
    replace("");
    edit(m);
  }
  const target = {
    groupId: group.id,
    assignmentId: "group",
    startDay,
    replaceRunId: replacement || undefined,
    versionId: source.versionId,
    locale,
  };
  const prior = library.runs.find((r) => r.id === replacement);
  const first = library.day + (prior ? 1 : 0),
    lastDay = prior ? prior.ends - 1 : library.last;
  const date = (day: number) =>
    calendarLabel(courseDate(library.origin, day), locale);

  return (
    <fieldset className="min-w-0 space-y-4 text-sm" disabled={disabled || busy}>
      {!mode ? (
        <>
          <div className="flex items-end gap-2 flex-wrap">
            <label className="grow min-w-0">
              {t("Шаблон сценария", "Scenario template", "情景模板")}
              <select
                className={input}
                value={source.versionId}
                onChange={(e) => {
                  changed();
                  replace("");
                  schedule(library.day);
                  choose(e.target.value);
                }}
              >
                <option value={library.original.versionId}>
                  {t("Экономический кризис", "Economic crisis", "经济危机")} ·{" "}
                  {t("Встроенный", "Built-in", "内置")}
                </option>
                {library.versions.map((v) => (
                  <option key={v.versionId} value={v.versionId}>
                    {v.rules.name} · {t("версия", "version", "版本")}{" "}
                    {v.revision}
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              variant="outline"
              onClick={() => startEdit("create")}
            >
              {t("Создать сценарий", "Create scenario", "创建情景")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => startEdit("copy")}
            >
              {t("Скопировать", "Copy", "复制")}
            </Button>
            {own && (
              <Button
                type="button"
                variant="outline"
                onClick={() => startEdit("edit")}
              >
                {t("Изменить", "Edit", "编辑")}
              </Button>
            )}
          </div>
          <p>
            {t("Срок в днях", "Duration in days", "天数")} ·{" "}
            {source.rules.duration}　
            {t("Изменение оплаты", "Pay change", "薪资变化")} ·{" "}
            {source.rules.payDeltaPct}%
          </p>
          {library.runs.map((r) => (
            <p key={r.id} className="text-muted-foreground">
              {r.starts > library.day
                ? t("Запланирован", "Scheduled", "已安排")
                : t("Действует", "Active", "生效中")}{" "}
              ·{" "}
              {r.builtin
                ? t("Экономический кризис", "Economic crisis", "经济危机")
                : r.name}{" "}
              · {t("версия", "version", "版本")} {r.revision} · {date(r.starts)}{" "}
              — {date(r.ends - 1)}
            </p>
          ))}
          {own && (
            <div className="flex items-end flex-wrap gap-3">
              {library.runs.some((r) => r.replaceable) && (
                <label>
                  {t("Заменить сценарий", "Replace scenario", "替换情景")}
                  <select
                    className={input}
                    value={replacement}
                    onChange={(e) => {
                      changed();
                      replace(e.target.value);
                      schedule(library.day + (e.target.value ? 1 : 0));
                    }}
                  >
                    <option value="">
                      {t("Без замены", "No replacement", "不替换")}
                    </option>
                    {library.runs
                      .filter((r) => r.replaceable)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.builtin
                            ? t(
                                "Экономический кризис",
                                "Economic crisis",
                                "经济危机",
                              )
                            : r.name}{" "}
                          · {r.revision} · {date(r.starts)}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label>
                {t("Дата начала", "Start date", "开始日期")}
                <CourseDateInput
                  origin={library.origin}
                  min={first}
                  max={lastDay}
                  day={startDay}
                  className={input}
                  onDay={(d) => {
                    changed();
                    schedule(d);
                  }}
                />
              </label>
              {!group.students.length && (
                <p>
                  {t(
                    "В группе пока нет студентов.",
                    "No students yet.",
                    "班级暂无学生。",
                  )}
                </p>
              )}
              <Button
                type="button"
                disabled={
                  !group.students.length ||
                  startDay < first ||
                  startDay > lastDay
                }
                onClick={() =>
                  run(async () => {
                    changed();
                    show(await send("preview", target));
                  })
                }
              >
                {t("Проверить сценарий", "Preview scenario", "预览情景")}
              </Button>
            </div>
          )}
        </>
      ) : (
        <Editor
          library={{ ...library, day: startDay }}
          source={source}
          mode={mode}
          cancel={() => {
            edit(undefined);
            changed();
          }}
          save={(d) =>
            run(async () => {
              const fields =
                mode === "edit"
                  ? { templateId: source.templateId, revision: source.revision }
                  : mode === "copy" || mode === "short"
                    ? { sourceVersionId: source.versionId, revision: 0 }
                    : { revision: 0 };
              const saved = await send("templates", {
                groupId: group.id,
                action: mode === "short" ? "copy" : mode,
                ...d,
                ...fields,
              });
              await reload();
              edit(undefined);
              changed();
              choose(saved.versionId);
              notify(
                t(
                  "Версия сохранена. Выберите дату начала, нажмите «Проверить сценарий», затем подтвердите запуск для всей группы.",
                  "Version saved. Select a date, then Preview scenario and Confirm launch.",
                  "版本已保存。请选择日期，预览情景后确认启动。",
                ),
              );
            })
          }
        />
      )}
      {forecast && (
        <div className="space-y-4 border-t pt-4">
          <GroupImpact forecast={forecast} key={forecast.previewId} authored />
          <LaunchGroup
            group={group}
            forecast={forecast}
            disabled={disabled || busy}
            onLaunch={() =>
              run(async () => {
                await send("runs", {
                  ...target,
                  previewId: forecast.previewId,
                  inputRevision: forecast.inputRevision,
                });
                changed();
                replace("");
                schedule(library.day);
                await reload();
                notify(
                  forecast.starts > library.day
                    ? t(
                        "Сценарий запланирован",
                        "Scenario scheduled",
                        "情景已安排",
                      )
                    : t("Сценарий запущен", "Scenario started", "情景已启动"),
                );
              })
            }
          />
        </div>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
    </fieldset>
  );
}
export function ScenarioPanel({
  group,
  disabled,
  remaining,
}: Props & { remaining: number }) {
  const { locale } = useDictionary(),
    t = labels(locale);
  const short = remaining > 0 && remaining < 7 && group.students.length > 0;
  const { data, error, refetch, isLoading } = useQuery<Library>({
    queryKey: ["scenario-templates", group.id, group.news_day, locale],

    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const res = await fetch(
        "/api/scenarios/templates?groupId=" + group.id + "&locale=" + locale,
        { cache: "no-store" },
      );
      const body = await res.json();
      if (!res.ok) throw Error(body.error);
      return body;
    },
  });
  return (
    <section className="space-y-4 p-4 min-w-0 [&_fieldset]:min-w-0 [&_select]:max-w-full [&_label]:min-w-0">
      <p className="text-sm text-muted-foreground">
        {t(
          "Создайте свой сценарий или измените копию готового. Сохранение шаблона не запускает кризис.",
          "Create or copy a scenario. Saving a template does not launch it.",
          "创建或复制情景。保存模板不会启动危机。",
        )}
      </p>
      {isLoading && (
        <p role="status">
          {t("Загружаем сценарии…", "Loading scenarios…", "正在加载情景…")}
        </p>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      )}
      {data && (
        <Scenarios
          library={data}
          short={short}
          reload={refetch}
          group={group}
          disabled={disabled}
        />
      )}
    </section>
  );
}
