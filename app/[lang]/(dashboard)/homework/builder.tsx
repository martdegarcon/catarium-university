"use client";
import { CourseDateInput } from "@/components/features/course-date-input";
import { courseDate, calendarLabel } from "@/lib/course-calendar";
import { answerText } from "./answer-guide";
import { useEffect, useState, useId } from "react";
import { useDictionary } from "@/hooks/use-dictionary";
import { type CatalogSpec, type Settings } from "@/lib/homework-catalog";
import { Plus, Copy, Trash2, Calculator, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  tables,
  isResearch,
  researchHints,
  arithmetic,
  tablesFor,
  type Table,
  type Mixed,
  comparisons,
  ops,
  activeOps,
  numericOps,
  type Metric,
  type Preview,
  type Column,
  type Filter,
} from "@/lib/homework-builder";
const input =
  "block w-full min-h-10 min-w-0 rounded-lg border bg-background px-3 py-2 text-sm leading-5";
const empty = (): Metric => ({ op: "count", field: "", base: [], target: [] });
async function request(body: object) {
  const r = await fetch("/api/homework/builder", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw Error([data.error, data.path].filter(Boolean).join(" · "));
  return data;
}
function condition(c: Column): Filter {
  return { field: c.name, op: "eq", value: c.values[0] ?? "" };
}
function Filters({
  cols,
  list,
  set,
  label,
}: {
  cols: Column[];
  list: Filter[];
  set: (v: Filter[]) => void;
  label: string;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">
          {label}
          {!list.length && " · все записи"}
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={list.length >= 8}
          onClick={() => set([...list, condition(cols[0])])}
        >
          <Plus />
          Условие
        </Button>
      </div>
      {list.map((f, i) => {
        const col = cols.find((c) => c.name === f.field) ?? cols[0];
        const update = (patch: Partial<Filter>) =>
          set(list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
        const listId = id + "-" + i;
        return (
          <div
            key={i}
            className="grid @xl/editor:grid-cols-[minmax(0,1fr)_135px_minmax(0,1fr)_auto] items-center gap-2"
          >
            <select
              aria-label="Поле условия"
              className={input}
              value={f.field}
              onChange={(e) =>
                update(condition(cols.find((c) => c.name === e.target.value)!))
              }
            >
              {cols.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
            <select
              aria-label="Сравнение"
              className={input}
              value={f.op}
              onChange={(e) => update({ op: e.target.value as Filter["op"] })}
            >
              {Object.entries(comparisons)
                .filter(([k]) =>
                  col.numeric
                    ? k !== "contains"
                    : !["gt", "gte", "lt", "lte"].includes(k),
                )
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </select>
            {["empty", "filled"].includes(f.op) ? (
              <span />
            ) : col.values.length > 0 &&
              col.values.length < 60 &&
              f.op !== "contains" ? (
              <select
                aria-label="Значение"
                className={input}
                value={f.value}
                onChange={(e) => update({ value: e.target.value })}
              >
                {col.values.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            ) : (
              <div>
                <input
                  aria-label="Значение"
                  className={input}
                  list={listId}
                  maxLength={500}
                  placeholder={col.numeric ? "Число" : "Введите значение"}
                  value={f.value}
                  onChange={(e) => update({ value: e.target.value })}
                />
                <datalist id={listId}>
                  {col.values.map((v) => (
                    <option key={v} value={v} />
                  ))}
                </datalist>
              </div>
            )}
            <Button
              type="button"
              aria-label="Удалить условие"
              variant="ghost"
              size="icon"
              onClick={() => set(list.filter((_, j) => j !== i))}
            >
              <Trash2 />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
export function Results({
  data,
  fields,
}: {
  data: Preview;
  fields?: { flag?: boolean }[];
}) {
  const [index, pick] = useState(-1);
  const answers = data.variants[index]?.answers ?? data.reference;
  const reasons = data.variants[index]?.reasons ?? data.reasons;
  const count = data.variants.length;
  return (
    <section className="space-y-3 rounded-xl border p-5">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <h3 className="font-semibold">Предпросмотр ответов</h3>
        <select
          aria-label="Вариант для проверки"
          className={input + " max-w-56"}
          value={index}
          onChange={(e) => pick(Number(e.target.value))}
        >
          <option value={-1}>Базовая страна</option>
          {data.variants.map((v, i) => (
            <option key={v.no} value={i}>
              Вариант № {v.no}
            </option>
          ))}
        </select>
      </div>
      <p className="text-sm">
        {count
          ? "Разных наборов ответов в группе — " +
            data.unique +
            " из " +
            count +
            "."
          : "Группа пока пуста. Показан расчёт по общей базе."}{" "}
        {data.unique < count &&
          "Есть совпадения. Добавьте контрольные вопросы или измените условия."}
      </p>
      {data.variants.some((v) => v.answers.includes("н/д")) && (
        <p className="text-sm text-amber-700">
          В некоторых вариантах есть пустые выборки. Правильный ответ для
          неопределённых значений — «н/д».
        </p>
      )}
      {fields && (
        <p className="text-sm text-muted-foreground">
          Ноль означает, что в выборке нет совпадений. Если делить нельзя,
          показано «н/д».{" "}
          {fields.some((f) => f.flag) &&
            "«Да» отмечает все организации с искомым значением."}
        </p>
      )}
      {data.labels.map((l, i) => (
        <div
          key={i}
          className="flex gap-4 justify-between border-t pt-2 text-sm"
        >
          <span className="break-words min-w-0">{l}</span>
          <strong>
            {answerText(answers[i], fields?.[i]?.flag)}
            {reasons?.[i] ? " · " + reasons[i] : ""}
          </strong>
        </div>
      ))}
    </section>
  );
}
type Group = {
  id: string;
  name: string;
  term: string;
  origin: string;
  day: number;
};
type Meta = { day: number; cols: Column[]; size: number; shared: boolean };
export function Builder({
  groups,
  group,
  select,
  saved,
  cancel,
  template,
}: {
  groups: Group[];
  group: string;
  select: (id: string) => void;
  cancel: () => void;
  saved: (id: string) => Promise<void>;
  template?: CatalogSpec;
}) {
  const { locale } = useDictionary();
  const origin = (groups.find((g) => g.id === group) ?? groups[0]).origin;
  const dataDate = (n?: number) =>
    n ? calendarLabel(courseDate(origin, n), locale) : "—";
  const seed = template?.definition;
  const [review, setReview] = useState(false);
  const [meta, settings] = useState<Settings>(() => ({
    submissionMode: template?.submissionMode ?? "fields",
    firstDay: template?.firstDay ?? 1,
    lastDay: template?.lastDay ?? groups.find((g) => g.id === group)?.day ?? 1,
    originalLanguage:
      template?.originalLanguage ??
      (locale === "en" || locale === "zh" ? locale : "ru"),
    archive: template?.archive,
    systemCheck:
      template?.systemCheck ??
      (!seed && template?.fields.length ? template.id : undefined),
    draftId: template?.draft ? template.id : undefined,
    facts: template?.facts ?? [],
  }));
  function configure(patch: Partial<Settings>) {
    settings((prev) => ({ ...prev, ...patch }));
    show(undefined);
    fail("");
  }

  const [d, set] = useState<Mixed>(() => {
    if (!seed)
      return {
        version: 2,
        title: template?.title ?? "",
        prompt: template?.prompt ?? "",
        controls: false,
        metrics: [],
        formulas: [],
      };
    const base = seed;
    if (base.version === 2) return base;
    return {
      version: 2,
      title: base.title,
      prompt: base.prompt,
      controls: base.controls,
      metrics: base.metrics.map((m) => ({ ...m, source: base.source })),
      formulas: [],
    };
  });
  const [metadata, load] = useState<Partial<Record<Table, Meta>>>({}),
    [preview, show] = useState<Preview>(),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [columnError, report] = useState<{ source: Table; message: string }>(),
    [retry, reload] = useState(0);
  const missing = tablesFor(d).find((t) => !metadata[t]);
  useEffect(() => {
    if (!missing) return;
    let live = true;
    request({ action: "columns", group, source: missing })
      .then((v) => {
        if (live) load((old) => ({ ...old, [missing]: v }));
      })
      .catch((e) => {
        if (live) report({ source: missing, message: e.message });
      });
    return () => {
      live = false;
    };
  }, [group, missing, retry]);
  function edit(patch: Partial<Mixed>) {
    set({ ...d, ...patch });
    show(undefined);
    fail("");
  }
  function remove(index: number) {
    const shift = (n: number) => (n > index ? n - 1 : n);
    edit({
      controls: d.metrics.length > 1 && d.controls,
      metrics: d.metrics.filter((_, i) => i !== index),
      formulas: d.formulas.map((f) => ({
        ...f,
        left: shift(f.left),
        right: shift(f.right),
      })),
    });
  }
  const full = d.metrics.length + d.formulas.length >= 21;
  async function submit(action: "preview" | "save" | "draft") {
    wait(true);
    fail("");
    try {
      const result = await request({
        action,
        group,
        definition: d,
        catalog: meta,
        previewDay: action === "save" ? preview?.day : undefined,
      });
      if (action !== "preview") await saved(result.id);
      else show(result);
    } catch (e) {
      show(undefined);
      if (action === "save") load({});
      fail(e instanceof Error ? e.message : "Ошибка соединения");
    } finally {
      wait(false);
    }
  }

  return (
    <fieldset
      disabled={busy}
      className="@container/editor w-full space-y-5 min-w-0 [&_label>select]:mt-1.5 [&_label>input:not([type=checkbox])]:mt-1.5"
    >
      <div className="space-y-4 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Конструктор заданий</h2>
          <Button variant="outline" size="sm" onClick={cancel}>
            К выбранному заданию
          </Button>
        </div>
        {template && (
          <p className="break-words text-sm text-muted-foreground">
            {template.draft ? "Черновик" : "Копия"} · {template.title}
          </p>
        )}
        <div className="flex flex-wrap gap-2 border-b pb-3">
          <Button
            variant={!review ? "secondary" : "ghost"}
            aria-pressed={!review}
            onClick={() => setReview(false)}
          >
            Условие
          </Button>
          <Button
            variant={review ? "secondary" : "ghost"}
            aria-pressed={review}
            onClick={() => setReview(true)}
          >
            Проверка преподавателя
          </Button>
        </div>
        <div hidden={review} className="space-y-4">
          {!template &&
            !d.title &&
            !d.prompt &&
            !d.metrics.length &&
            !d.formulas.length && (
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-sm">Начать с примера</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit({
                      title: "От заявления к вакансии",
                      prompt:
                        "Посчитайте число инициаторов и среднюю нижнюю границу оплаты вакансий из новостей. Выберите сюжет, назовите политика, партию и компанию. Сопоставьте даты открытия набора и выступления. Есть ли отдельный набор по закону? Подкрепите вывод строкой выгрузки.",
                      metrics: [
                        {
                          ...empty(),
                          source: "storyLinks",
                          op: "countDistinct",
                          field: "Инициатор",
                        },
                        {
                          ...empty(),
                          source: "storyLinks",
                          op: "avg",
                          field: "Зарплата от",
                        },
                        {
                          ...empty(),
                          source: "storyLinks",
                          op: "sum",
                          field: "Расходы по закону",
                        },
                      ],
                    })
                  }
                >
                  Политики и вакансии
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit({
                      title: "Карьера до политики",
                      prompt:
                        "Сравните продолжительность работы аналитиком с другими этапами карьеры. Подкрепите выводы записями двух политиков. Объясните границы модели.",
                      metrics: [
                        {
                          ...empty(),
                          source: "careers",
                          op: "avg",
                          field: "Лет",
                          base: [
                            { field: "Этап", op: "eq", value: "Аналитик" },
                          ],
                        },
                        {
                          ...empty(),
                          source: "careers",
                          op: "countDistinct",
                          field: "Имя",
                          base: [
                            {
                              field: "Этап",
                              op: "eq",
                              value: "Руководитель отдела",
                            },
                          ],
                        },
                      ],
                    })
                  }
                >
                  Карьеры
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit({
                      title: "Связи и публичные решения",
                      prompt:
                        "Сопоставьте протокол с выступлениями обоих участников и их карьерными путями. Подтвердите выводы строками выгрузок. Объясните, что можно заключить о личном знакомстве по совпадению вузов.",
                      metrics: [
                        {
                          ...empty(),
                          source: "discussions",
                          base: [
                            {
                              field: "Формат",
                              op: "eq",
                              value: "Очная встреча",
                            },
                          ],
                        },
                        {
                          ...empty(),
                          source: "discussions",
                          op: "countDistinct",
                          field: "Компания",
                        },
                        {
                          ...empty(),
                          source: "speeches",
                          op: "countDistinct",
                          field: "Имя",
                        },
                        {
                          ...empty(),
                          source: "connections",
                          base: [
                            { field: "Общие вузы", op: "filled", value: "" },
                            { field: "Встреч", op: "eq", value: "0" },
                          ],
                        },
                        {
                          ...empty(),
                          source: "careers",
                          op: "avg",
                          field: "Лет",
                          base: [
                            { field: "Этап", op: "eq", value: "Аналитик" },
                          ],
                        },
                      ],
                    })
                  }
                >
                  Политические связи · с дня 4
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit({
                      title: "Перестановки в правительстве",
                      prompt:
                        "Сравните биографии прежнего и нового министров по одному из кадровых решений. Проверьте по новостям, можно ли установить причину отставки.",
                      metrics: [
                        {
                          ...empty(),
                          source: "transfers",
                          op: "countDistinct",
                          field: "Министерство",
                        },
                        {
                          ...empty(),
                          source: "transfers",
                          op: "countDistinct",
                          field: "Участники",
                        },
                        {
                          ...empty(),
                          source: "careers",
                          op: "countDistinct",
                          field: "Имя",
                          base: [
                            { field: "В правительстве", op: "eq", value: "Да" },
                            {
                              field: "Этап",
                              op: "eq",
                              value: "Руководитель отдела",
                            },
                          ],
                        },
                      ],
                    })
                  }
                >
                  Смена министров · с дня 8
                </Button>
              </div>
            )}
          <div className="grid @lg/editor:grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
            <label>
              Группа для проверки
              <select
                className={input}
                value={group}
                onChange={(e) => {
                  report(undefined);
                  load({});
                  select(e.target.value);
                  edit({});
                }}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} · {g.term}
                  </option>
                ))}
              </select>
            </label>
            <div className="self-center text-muted-foreground">
              {!!d.metrics.length && metadata[d.metrics[0].source] && (
                <span className="block">
                  Данные на {dataDate(metadata[d.metrics[0].source]?.day)}
                </span>
              )}
              Таблиц · {tablesFor(d).length} &nbsp; Показателей ·{" "}
              {d.metrics.length + d.formulas.length} из 21
            </div>
          </div>
          <label className="block text-sm">
            Название задания
            <textarea
              rows={2}
              className={input + " mt-1.5 [field-sizing:content]"}
              aria-label="Название задания"
              placeholder="Например, Сравнение вакансий"
              maxLength={160}
              value={d.title}
              onChange={(e) => edit({ title: e.target.value })}
            />
          </label>
          <label className="block text-sm">
            Задание для анализа
            <textarea
              className={input + " mt-1.5 min-h-28 [field-sizing:content]"}
              aria-label="Задание для анализа"
              placeholder="Что нужно проанализировать и какие выводы обосновать?"
              rows={3}
              maxLength={12000}
              value={d.prompt}
              onChange={(e) => edit({ prompt: e.target.value })}
            />
          </label>
          <div className="grid @sm/editor:grid-cols-2 gap-4 text-sm">
            <label>
              Формат сдачи
              <select
                className={input}
                value={meta.submissionMode}
                onChange={(e) =>
                  configure({
                    submissionMode: e.target
                      .value as Settings["submissionMode"],
                  })
                }
              >
                <option value="fields">Поля ответа</option>
                <option value="single_pdf">Один PDF</option>
              </select>
            </label>
            <label>
              Язык оригинала
              <select
                className={input}
                value={meta.originalLanguage}
                onChange={(e) =>
                  configure({
                    originalLanguage: e.target
                      .value as Settings["originalLanguage"],
                  })
                }
              >
                <option value="ru">Русский</option>
                <option value="en">English</option>
                <option value="zh">中文</option>
              </select>
            </label>
            {(["firstDay", "lastDay"] as const).map((k) => (
              <label key={k}>
                {k === "firstDay" ? "Данные с" : "Данные по"}
                <CourseDateInput
                  origin={origin}
                  className={input}
                  day={meta[k]}
                  min={k === "lastDay" ? meta.firstDay || 1 : 1}
                  onDay={(n) => configure({ [k]: n })}
                />
              </label>
            ))}
          </div>
        </div>
        {review && (
          <p className="text-sm text-muted-foreground">
            Показатели и факты для проверки видны только преподавателю.
          </p>
        )}
      </div>
      {review && (
        <>
          <section className="space-y-3 rounded-2xl border bg-card p-5">
            {meta.systemCheck && (
              <div className="space-y-2 border-b pb-4">
                <h3 className="font-semibold">Показатели исходного задания</h3>
                {template?.fields.map((f, i) => (
                  <p key={i} className="text-sm">
                    {f.label}
                  </p>
                ))}
                <Button
                  variant="outline"
                  onClick={() => configure({ systemCheck: undefined })}
                >
                  Убрать показатели исходного задания
                </Button>
              </div>
            )}
            <h3 className="font-semibold">Факты для проверки</h3>
            {meta.facts.map((f, i) => (
              <div className="space-y-2 rounded-xl bg-muted/40 p-3" key={i}>
                {(["statement", "source", "explanation"] as const).map(
                  (key, j) => (
                    <label className="block text-sm" key={key}>
                      {["Утверждение", "Источник", "Пояснение"][j]}
                      <textarea
                        className={input}
                        rows={2}
                        value={f[key]}
                        onChange={(e) =>
                          configure({
                            facts: meta.facts.map((v, n) =>
                              i === n ? { ...v, [key]: e.target.value } : v,
                            ),
                          })
                        }
                      />
                    </label>
                  ),
                )}
                <Button
                  variant="ghost"
                  onClick={() =>
                    configure({ facts: meta.facts.filter((_, n) => i !== n) })
                  }
                >
                  Удалить факт
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              onClick={() =>
                configure({
                  facts: [
                    ...meta.facts,
                    { statement: "", source: "", explanation: "" },
                  ],
                })
              }
            >
              <Plus />
              Добавить факт
            </Button>
          </section>
          {!!d.metrics.length && (
            <p className="text-sm text-muted-foreground">
              Все условия в одном блоке действуют одновременно. Для списков знак
              «=» проверяет наличие выбранного значения.
            </p>
          )}
          {d.metrics.map((m, i) => {
            const meta = metadata[m.source],
              cols = meta?.cols ?? [];
            const linked = d.formulas.some(
              (f) => f.left === i || f.right === i,
            );
            const update = (patch: Partial<Mixed["metrics"][number]>) =>
              edit({
                metrics: d.metrics.map((v, j) =>
                  j === i ? { ...v, ...patch } : v,
                ),
              });
            const fields = cols.filter(
              (c) => ["countDistinct", "leaders"].includes(m.op) || c.numeric,
            );
            return (
              <div key={i} className="space-y-3 rounded-2xl border bg-card p-5">
                <div className="flex items-center gap-2">
                  <h3 className="mr-auto font-semibold">Показатель {i + 1}</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={full}
                    onClick={() => edit({ metrics: [...d.metrics, m] })}
                  >
                    <Copy />
                    Копировать
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Удалить показатель"
                    title={
                      linked
                        ? "Сначала удалите или измените связанную формулу"
                        : "Удалить показатель"
                    }
                    disabled={linked}
                    onClick={() => remove(i)}
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3 items-center">
                  <label className="text-sm">
                    Таблица
                    <select
                      className={input}
                      aria-label="Таблица показателя"
                      value={m.source}
                      onChange={(e) =>
                        update({ ...empty(), source: e.target.value as Table })
                      }
                    >
                      {Object.entries(tables).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="text-xs text-muted-foreground">
                    {meta ? (
                      meta.size +
                      " строк · " +
                      meta.cols.length +
                      " полей · " +
                      (meta.shared ? "Общая выборка" : "Личный вариант")
                    ) : columnError?.source === m.source &&
                      missing === m.source ? (
                      <span role="alert" className="text-destructive">
                        {columnError.message}{" "}
                        <button
                          type="button"
                          className="underline"
                          onClick={() => {
                            report(undefined);
                            reload((n) => n + 1);
                          }}
                        >
                          Проверить ещё раз
                        </button>
                      </span>
                    ) : (
                      "Загрузка полей…"
                    )}
                    <br />
                    {isResearch(m.source)
                      ? researchHints[m.source]
                      : m.source === "partyMembers" ||
                          m.source === "ministryMembers"
                        ? "Одна строка на членство. Для подсчёта людей выберите разные имена."
                        : m.source === "results"
                          ? "Одна строка на завершённый проект. Изменения в KAT, включая расходы на оплату труда."
                          : m.source === "responses"
                            ? "Одна строка на опубликованное заявление партии."
                            : m.source === "coverage"
                              ? "Одна строка на новость с текстом публикации."
                              : m.source === "news"
                                ? "Одна строка на новость."
                                : m.source === "vacancies"
                                  ? "Одна строка на вакансию с данными работодателя."
                                  : m.source === "companies"
                                    ? "Одна строка на компанию с данными о вакансиях."
                                    : "Смена таблицы сбросит только этот показатель."}
                  </p>
                </div>
                {meta && (
                  <>
                    <div className="flex gap-2">
                      <select
                        aria-label="Расчёт"
                        className={input}
                        value={m.op}
                        onChange={(e) => {
                          const op = e.target.value as Metric["op"];
                          update({
                            op,
                            target:
                              op === "share" || op === "rank"
                                ? [condition(cols[0])]
                                : [],
                            field:
                              op === "countDistinct" || op === "leaders"
                                ? cols[0].name
                                : numericOps.includes(op)
                                  ? cols.find((c) => c.numeric)!.name
                                  : "",
                          });
                        }}
                      >
                        {Object.entries(activeOps)
                          .filter(
                            ([op]) =>
                              !numericOps.includes(op) ||
                              cols.some((c) => c.numeric),
                          )
                          .map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                      </select>
                      {(numericOps.includes(m.op) ||
                        m.op === "countDistinct" ||
                        m.op === "leaders") && (
                        <select
                          aria-label="Поле расчёта"
                          className={input}
                          value={m.field}
                          onChange={(e) => update({ field: e.target.value })}
                        >
                          {fields.map((c) => (
                            <option key={c.name}>{c.name}</option>
                          ))}
                        </select>
                      )}
                    </div>
                    <Filters
                      cols={cols}
                      label={m.op === "share" ? "Знаменатель" : "Выборка"}
                      list={m.base}
                      set={(base) => update({ base })}
                    />
                    {(m.op === "share" || m.op === "rank") && (
                      <Filters
                        cols={cols}
                        label={
                          m.op === "rank"
                            ? "Запись для определения места"
                            : "Числитель внутри выборки"
                        }
                        list={m.target}
                        set={(target) => update({ target })}
                      />
                    )}
                  </>
                )}
              </div>
            );
          })}
          <Button
            variant="outline"
            disabled={full || !!meta.systemCheck}
            onClick={() =>
              edit({
                metrics: [
                  ...d.metrics,
                  {
                    ...empty(),
                    source: d.metrics.at(-1)?.source ?? "people",
                  },
                ],
              })
            }
          >
            <Plus />
            Добавить показатель
          </Button>
          {d.formulas.map((f, i) => {
            function patch(change: Partial<typeof f>) {
              edit({
                formulas: d.formulas.map((v, j) =>
                  i === j ? { ...f, ...change } : v,
                ),
              });
            }
            return (
              <section
                key={i}
                className="rounded-2xl border bg-card p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">
                    Показатель {d.metrics.length + i + 1} · Формула
                  </h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Удалить формулу"
                    onClick={() =>
                      edit({ formulas: d.formulas.filter((_, j) => j !== i) })
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
                <select
                  aria-label="Операция"
                  className={input}
                  value={f.op}
                  onChange={(e) => patch({ op: e.target.value as typeof f.op })}
                >
                  {Object.entries(arithmetic)
                    .filter(([op]) => op === "sum" || op === "difference")
                    .map(([k, v]) => (
                      <option value={k} key={k}>
                        {v}
                      </option>
                    ))}
                </select>
                <div className="flex items-center gap-2">
                  {(["left", "right"] as const).map((key) => (
                    <div
                      className="flex items-center min-w-0 flex-1 gap-2"
                      key={key}
                    >
                      {key === "right" && (
                        <strong>
                          {f.op === "sum"
                            ? "+"
                            : f.op === "difference"
                              ? "−"
                              : "÷"}
                        </strong>
                      )}
                      <select
                        aria-label={
                          key === "left"
                            ? "Первый показатель"
                            : "Второй показатель"
                        }
                        className={input}
                        value={f[key]}
                        onChange={(e) =>
                          patch({ [key]: Number(e.target.value) })
                        }
                      >
                        {d.metrics.map((m, j) => (
                          <option value={j} key={j}>
                            № {j + 1} · {tables[m.source]} · {ops[m.op]}{" "}
                            {m.field}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                  {f.op === "percent" && <span>×100</span>}
                </div>
                {f.left === f.right && (
                  <p className="text-destructive text-sm">
                    Выберите два разных показателя.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Расчёт по ответам, округлённым до сотых. При делении на ноль
                  правильный ответ — «н/д».
                </p>
              </section>
            );
          })}
          {d.metrics.length >= 2 && (
            <Button
              className="ml-2"
              variant="outline"
              disabled={full}
              onClick={() =>
                edit({
                  formulas: [
                    ...d.formulas,
                    { left: 0, right: 1, op: "difference" },
                  ],
                })
              }
            >
              <Calculator />
              Добавить формулу
            </Button>
          )}
          {!!d.metrics.length && (
            <label className="flex items-start gap-3 rounded-xl bg-muted/50 p-4 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={d.controls}
                onChange={(e) => edit({ controls: e.target.checked })}
              />
              <span>
                Добавить три вопроса по личному Катариуму
                <br />
                <span className="text-muted-foreground">
                  Число состоящих в браке, число родителей и сумма детей
                  помогают различать ответы студентов.
                </span>
              </span>
            </label>
          )}
          {preview && !!d.metrics.length && (
            <>
              <p className="text-sm font-medium">
                Проверено по данным на {dataDate(preview.day)}
              </p>
              <Results data={preview} />
            </>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => submit("draft")}>
          Сохранить черновик
        </Button>
        {!!d.metrics.length && (
          <Button
            disabled={
              !!missing || busy || d.formulas.some((f) => f.left === f.right)
            }
            variant="outline"
            onClick={() => submit("preview")}
          >
            <Calculator />
            Проверить расчёты
          </Button>
        )}
        <Button
          disabled={(!!d.metrics.length && !preview) || busy}
          onClick={() => submit("save")}
        >
          <Save />
          Сохранить в банк
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {d.metrics.length ? "Проверьте расчёты перед сохранением. " : ""}Группа
        получит задание только после выдачи.
      </p>
    </fieldset>
  );
}
