"use client";
import { registryLabel } from "@/lib/registry-label";
import { courseLabel } from "@/lib/course-labels";
import { useUiText } from "@/hooks/use-ui-text";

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
  researchHint,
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
  const ui = useUiText();
  const { locale } = useDictionary();

  const id = useId();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">
          {label}
          {!list.length && ui(" · все записи", " · all records", " · 全部记录")}
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={list.length >= 8}
          onClick={() => set([...list, condition(cols[0])])}
        >
          <Plus />
          {ui("Условие", "Condition", "条件")}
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
              aria-label={ui("Поле условия", "Filter field", "筛选字段")}
              className={input}
              value={f.field}
              onChange={(e) =>
                update(condition(cols.find((c) => c.name === e.target.value)!))
              }
            >
              {cols.map((c) => (
                <option key={c.name} value={c.name}>
                  {registryLabel(c.name, locale)}
                </option>
              ))}
            </select>
            <select
              aria-label={ui("Сравнение", "Comparison", "比较")}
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
                    {courseLabel(v, locale)}
                  </option>
                ))}
            </select>
            {["empty", "filled"].includes(f.op) ? (
              <span />
            ) : col.values.length > 0 &&
              col.values.length < 60 &&
              f.op !== "contains" ? (
              <select
                aria-label={ui("Значение", "Value", "值")}
                className={input}
                value={f.value}
                onChange={(e) => update({ value: e.target.value })}
              >
                {col.values.map((v) => (
                  <option key={v} value={v}>
                    {registryLabel(v, locale)}
                  </option>
                ))}
              </select>
            ) : (
              <div>
                <input
                  aria-label={ui("Значение", "Value", "值")}
                  className={input}
                  list={listId}
                  maxLength={500}
                  placeholder={
                    col.numeric
                      ? ui("Число", "Number", "数字")
                      : ui("Введите значение", "Enter a value", "输入值")
                  }
                  value={registryLabel(f.value, locale)}
                  onChange={(e) =>
                    update({
                      value:
                        col.values.find(
                          (v) => registryLabel(v, locale) === e.target.value,
                        ) ?? e.target.value,
                    })
                  }
                />
                <datalist id={listId}>
                  {col.values.map((v) => (
                    <option key={v} value={registryLabel(v, locale)} />
                  ))}
                </datalist>
              </div>
            )}
            <Button
              type="button"
              aria-label={ui("Удалить условие", "Remove condition", "删除条件")}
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
  const ui = useUiText();
  const { locale } = useDictionary();

  const [index, pick] = useState(-1);
  const answers = data.variants[index]?.answers ?? data.reference;
  const reasons = data.variants[index]?.reasons ?? data.reasons;
  const count = data.variants.length;
  return (
    <section className="space-y-3 rounded-xl border p-5">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <h3 className="font-semibold">
          {ui("Предпросмотр ответов", "Answer preview", "答案预览")}
        </h3>
        <select
          aria-label={ui(
            "Вариант для проверки",
            "Variant to check",
            "待核对的版本",
          )}
          className={input + " max-w-56"}
          value={index}
          onChange={(e) => pick(Number(e.target.value))}
        >
          <option value={-1}>
            {ui("Базовая страна", "Reference data", "基准数据")}
          </option>
          {data.variants.map((v, i) => (
            <option key={v.no} value={i}>
              {ui("Вариант №", "Variant", "版本")} {v.no}
            </option>
          ))}
        </select>
      </div>
      <p className="text-sm">
        {count
          ? ui(
              "Разных наборов ответов в группе — ",
              "Distinct answer sets in this group · ",
              "本组不同的答案组合 · ",
            ) +
            data.unique +
            ui(" из ", " of ", " / ") +
            count +
            "."
          : ui(
              "Группа пока пуста. Показан расчёт по общей базе.",
              "This group is empty. The preview uses the reference data.",
              "小组暂无学生。预览使用基准数据。",
            )}{" "}
        {data.unique < count &&
          ui(
            "Есть совпадения. Добавьте контрольные вопросы или измените условия.",
            "Some answers match. Add cross-checks or change the conditions.",
            "部分答案相同。请添加核对题或修改条件。",
          )}
      </p>
      {data.variants.some((v) => v.answers.includes("н/д")) && (
        <p className="text-sm text-amber-700">
          {ui(
            "В некоторых вариантах есть пустые выборки. Правильный ответ для неопределённых значений — «н/д».",
            "Some samples are empty. The correct entry for undefined values is “N/A”.",
            "部分版本的样本为空。未定义值应填“不适用”。",
          )}
        </p>
      )}
      {fields && (
        <p className="text-sm text-muted-foreground">
          {ui(
            "Ноль означает, что в выборке нет совпадений. Если делить нельзя, показано «н/д».",
            "Zero means no records matched. An undefined ratio is shown as “N/A”.",
            "零表示没有匹配记录。无法计算的比例显示为“不适用”。",
          )}{" "}
          {fields.some((f) => f.flag) &&
            ui(
              "«Да» отмечает все организации с искомым значением.",
              "Yes marks every organization that meets the condition.",
              "“是”表示该机构符合条件。",
            )}
        </p>
      )}
      {data.labels.map((l, i) => (
        <div
          key={i}
          className="flex gap-4 justify-between border-t pt-2 text-sm"
        >
          <span className="break-words min-w-0">{l}</span>
          <strong>
            {answerText(answers[i], fields?.[i]?.flag, locale)}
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
  const ui = useUiText();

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
      fail(
        e instanceof Error
          ? e.message
          : ui("Ошибка соединения", "Connection failed", "连接失败"),
      );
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
          <h2 className="text-xl font-semibold">
            {ui("Конструктор заданий", "Assignment builder", "作业编辑器")}
          </h2>
          <Button variant="outline" size="sm" onClick={cancel}>
            {ui(
              "К выбранному заданию",
              "Back to selected assignment",
              "返回所选作业",
            )}
          </Button>
        </div>
        {template && (
          <p className="break-words text-sm text-muted-foreground">
            {template.draft
              ? ui("Черновик", "Draft", "草稿")
              : ui("Копия", "Copy", "副本")}{" "}
            · {template.title}
          </p>
        )}
        <div className="flex flex-wrap gap-2 border-b pb-3">
          <Button
            variant={!review ? "secondary" : "ghost"}
            aria-pressed={!review}
            onClick={() => setReview(false)}
          >
            {ui("Условие", "Condition", "条件")}
          </Button>
          <Button
            variant={review ? "secondary" : "ghost"}
            aria-pressed={review}
            onClick={() => setReview(true)}
          >
            {ui("Проверка преподавателя", "Instructor review", "教师核对")}
          </Button>
        </div>
        <div hidden={review} className="space-y-4">
          {!template &&
            !d.title &&
            !d.prompt &&
            !d.metrics.length &&
            !d.formulas.length && (
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-sm">
                  {ui(
                    "Начать с примера",
                    "Start from an example",
                    "从示例开始",
                  )}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit({
                      title: ui(
                        "От заявления к вакансии",
                        "From a statement to a job opening",
                        "从声明到招聘",
                      ),
                      prompt: ui(
                        "Посчитайте число инициаторов и среднюю нижнюю границу оплаты вакансий из новостей. Выберите сюжет, назовите политика, партию и компанию. Сопоставьте даты открытия набора и выступления. Есть ли отдельный набор по закону? Подкрепите вывод строкой выгрузки.",
                        "Count the sponsors and calculate the average lower pay bound for jobs in the news. Choose a story and identify the politician, party and company. Compare the hiring and statement dates. Is there separate hiring under the law? Cite a row from the export.",
                        "统计发起人数并计算新闻中职位的平均薪资下限。选择一个专题，指出政治人物、政党和公司。比较招聘与声明日期。是否依据该法律单独招聘？请引用导出表中的记录支持结论。",
                      ),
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
                  {ui(
                    "Политики и вакансии",
                    "Politicians and vacancies",
                    "政治人物与职位",
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit({
                      title: ui(
                        "Карьера до политики",
                        "Careers before politics",
                        "从政前的职业",
                      ),
                      prompt: ui(
                        "Сравните продолжительность работы аналитиком с другими этапами карьеры. Подкрепите выводы записями двух политиков. Объясните границы модели.",
                        "Compare time spent as an analyst with other career stages. Use records from two politicians and explain the limits of the model.",
                        "比较担任分析师与其他职业阶段的时长。引用两位政治人物的记录，说明模型的局限。",
                      ),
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
                  {ui("Карьеры", "Careers", "职业经历")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit({
                      title: ui(
                        "Связи и публичные решения",
                        "Connections and public decisions",
                        "人际关系与公共决策",
                      ),
                      prompt: ui(
                        "Сопоставьте протокол с выступлениями обоих участников и их карьерными путями. Подтвердите выводы строками выгрузок. Объясните, что можно заключить о личном знакомстве по совпадению вузов.",
                        "Compare the minutes with both participants’ statements and careers. Cite exported records. Explain what attending the same university tells you about whether they knew each other.",
                        "将会议纪要与两位参与者的发言及职业经历进行比较。引用导出记录，说明仅凭就读同一所大学可以对两人是否相识作出哪些判断。",
                      ),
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
                  {ui(
                    "Политические связи · с дня 4",
                    "Political connections · from day 4",
                    "政治关系 · 第 4 天起",
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit({
                      title: ui(
                        "Перестановки в правительстве",
                        "Cabinet reshuffle",
                        "政府改组",
                      ),
                      prompt: ui(
                        "Сравните биографии прежнего и нового министров по одному из кадровых решений. Проверьте по новостям, можно ли установить причину отставки.",
                        "Choose a personnel decision. Compare the former and new ministers’ biographies. Check whether news reports establish the reason for the resignation.",
                        "选择一项人事决定，比较前任与新任部长的履历。核查新闻能否说明辞职原因。",
                      ),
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
                  {ui(
                    "Смена министров · с дня 8",
                    "Ministerial changes · from day 8",
                    "部长变更 · 第 8 天起",
                  )}
                </Button>
              </div>
            )}
          <div className="grid @lg/editor:grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
            <label>
              {ui("Группа для проверки", "Group to check", "核对小组")}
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
                  {ui("Данные на", "Data as of", "数据截至")}{" "}
                  {dataDate(metadata[d.metrics[0].source]?.day)}
                </span>
              )}
              {ui("Таблиц ·", "Tables ·", "数据表 ·")} {tablesFor(d).length}{" "}
              {ui("  Показателей ·", "  Metrics ·", "  指标 ·")}{" "}
              {d.metrics.length + d.formulas.length}{" "}
              {ui("из 21", "of 21", "/ 21")}
            </div>
          </div>
          <label className="block text-sm">
            {ui("Название задания", "Assignment title", "作业标题")}
            <textarea
              rows={2}
              className={input + " mt-1.5 [field-sizing:content]"}
              aria-label={ui(
                "Название задания",
                "Assignment title",
                "作业标题",
              )}
              placeholder={ui(
                "Например, Сравнение вакансий",
                "For example, Job comparison",
                "例如，职位比较",
              )}
              maxLength={160}
              value={d.title}
              onChange={(e) => edit({ title: e.target.value })}
            />
          </label>
          <label className="block text-sm">
            {ui("Задание для анализа", "Analysis task", "分析任务")}
            <textarea
              className={input + " mt-1.5 min-h-28 [field-sizing:content]"}
              aria-label={ui(
                "Задание для анализа",
                "Analysis task",
                "分析任务",
              )}
              placeholder={ui(
                "Что нужно проанализировать и какие выводы обосновать?",
                "What should students analyze and which conclusions should they support?",
                "学生应分析什么？需要论证哪些结论？",
              )}
              rows={3}
              maxLength={12000}
              value={d.prompt}
              onChange={(e) => edit({ prompt: e.target.value })}
            />
          </label>
          <div className="grid @sm/editor:grid-cols-2 gap-4 text-sm">
            <label>
              {ui("Формат сдачи", "Submission format", "提交格式")}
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
                <option value="fields">
                  {ui("Поля ответа", "Answer fields", "答题栏")}
                </option>
                <option value="single_pdf">
                  {ui("Один PDF", "One PDF", "一个 PDF 文件")}
                </option>
              </select>
            </label>
            <label>
              {ui("Язык оригинала", "Original language", "原文语言")}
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
                <option value="ru">{ui("Русский", "Russian", "俄语")}</option>
                <option value="en">English</option>
                <option value="zh">中文</option>
              </select>
            </label>
            {(["firstDay", "lastDay"] as const).map((k) => (
              <label key={k}>
                {k === "firstDay"
                  ? ui("Данные с", "Data from", "数据起始日期")
                  : ui("Данные по", "Data through", "数据截止日期")}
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
            {ui(
              "Показатели и факты для проверки видны только преподавателю.",
              "Only the instructor sees the metrics and facts used for review.",
              "仅教师可以查看核对用的指标和事实。",
            )}
          </p>
        )}
      </div>
      {review && (
        <>
          <section className="space-y-3 rounded-2xl border bg-card p-5">
            {meta.systemCheck && (
              <div className="space-y-2 border-b pb-4">
                <h3 className="font-semibold">
                  {ui(
                    "Показатели исходного задания",
                    "Original assignment metrics",
                    "原作业指标",
                  )}
                </h3>
                {template?.fields.map((f, i) => (
                  <p key={i} className="text-sm">
                    {f.label}
                  </p>
                ))}
                <Button
                  variant="outline"
                  onClick={() => configure({ systemCheck: undefined })}
                >
                  {ui(
                    "Убрать показатели исходного задания",
                    "Remove original metrics",
                    "移除原作业指标",
                  )}
                </Button>
              </div>
            )}
            <h3 className="font-semibold">
              {ui("Факты для проверки", "Facts to check", "待核对的事实")}
            </h3>
            {meta.facts.map((f, i) => (
              <div className="space-y-2 rounded-xl bg-muted/40 p-3" key={i}>
                {(["statement", "source", "explanation"] as const).map(
                  (key, j) => (
                    <label className="block text-sm" key={key}>
                      {
                        [
                          ui("Утверждение", "Statement", "陈述"),
                          ui("Источник", "Source", "来源"),
                          ui("Пояснение", "Explanation", "说明"),
                        ][j]
                      }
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
                  {ui("Удалить факт", "Remove fact", "删除事实")}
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
              {ui("Добавить факт", "Add fact", "添加事实")}
            </Button>
          </section>
          {!!d.metrics.length && (
            <p className="text-sm text-muted-foreground">
              {ui(
                "Все условия в одном блоке действуют одновременно. Для списков знак «=» проверяет наличие выбранного значения.",
                "All conditions in a block must hold. For lists, “=” checks whether the selected value is present.",
                "同一组内的所有条件需同时满足。对于列表，“=”表示包含所选值。",
              )}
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
                  <h3 className="mr-auto font-semibold">
                    {ui("Показатель", "Metric", "指标")} {i + 1}
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={full}
                    onClick={() => edit({ metrics: [...d.metrics, m] })}
                  >
                    <Copy />
                    {ui("Копировать", "Copy", "复制")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={ui(
                      "Удалить показатель",
                      "Remove metric",
                      "删除指标",
                    )}
                    title={
                      linked
                        ? ui(
                            "Сначала удалите или измените связанную формулу",
                            "Change or delete the linked formula first",
                            "请先修改或删除关联公式",
                          )
                        : ui("Удалить показатель", "Remove metric", "删除指标")
                    }
                    disabled={linked}
                    onClick={() => remove(i)}
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3 items-center">
                  <label className="text-sm">
                    {ui("Таблица", "Table", "数据表")}
                    <select
                      className={input}
                      aria-label={ui(
                        "Таблица показателя",
                        "Source table",
                        "指标数据表",
                      )}
                      value={m.source}
                      onChange={(e) =>
                        update({ ...empty(), source: e.target.value as Table })
                      }
                    >
                      {Object.entries(tables).map(([k, v]) => (
                        <option key={k} value={k}>
                          {courseLabel(v, locale)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="text-xs text-muted-foreground">
                    {meta ? (
                      meta.size +
                      ui(" строк · ", " rows · ", " 行 · ") +
                      meta.cols.length +
                      ui(" полей · ", " fields · ", " 字段 · ") +
                      (meta.shared
                        ? ui("Общая выборка", "Shared data", "公共数据")
                        : ui("Личный вариант", "Student variant", "学生版本"))
                    ) : columnError?.source === m.source &&
                      missing === m.source ? (
                      <span role="alert" className="text-destructive">
                        {courseLabel(columnError.message, locale)}{" "}
                        <button
                          type="button"
                          className="underline"
                          onClick={() => {
                            report(undefined);
                            reload((n) => n + 1);
                          }}
                        >
                          {ui("Проверить ещё раз", "Check again", "重新检查")}
                        </button>
                      </span>
                    ) : (
                      ui("Загрузка полей…", "Loading fields…", "正在加载字段…")
                    )}
                    <br />
                    {isResearch(m.source)
                      ? researchHint(m.source, locale)
                      : m.source === "partyMembers" ||
                          m.source === "ministryMembers"
                        ? ui(
                            "Одна строка на членство. Для подсчёта людей выберите разные имена.",
                            "One row per membership. Count distinct names to count people.",
                            "每条成员关系占一行。统计人数时，请按姓名去重。",
                          )
                        : m.source === "results"
                          ? ui(
                              "Одна строка на завершённый проект. Изменения в KAT, включая расходы на оплату труда.",
                              "One row per completed project. Changes in KAT include payroll costs.",
                              "每个已完成项目占一行。金额变动以 KAT 计，包含人工成本。",
                            )
                          : m.source === "responses"
                            ? ui(
                                "Одна строка на опубликованное заявление партии.",
                                "One row per published party statement.",
                                "每条已发布政党声明占一行。",
                              )
                            : m.source === "coverage"
                              ? ui(
                                  "Одна строка на новость с текстом публикации.",
                                  "One row per article, including the text.",
                                  "每篇新闻占一行，含正文。",
                                )
                              : m.source === "news"
                                ? ui(
                                    "Одна строка на новость.",
                                    "One row per article.",
                                    "每篇新闻占一行。",
                                  )
                                : m.source === "vacancies"
                                  ? ui(
                                      "Одна строка на вакансию с данными работодателя.",
                                      "One row per job with employer details.",
                                      "每个职位占一行，含雇主信息。",
                                    )
                                  : m.source === "companies"
                                    ? ui(
                                        "Одна строка на компанию с данными о вакансиях.",
                                        "One row per company with job details.",
                                        "每家公司占一行，含职位信息。",
                                      )
                                    : ui(
                                        "Смена таблицы сбросит только этот показатель.",
                                        "Switching tables resets only this metric.",
                                        "切换数据表仅重置该指标。",
                                      )}
                  </p>
                </div>
                {meta && (
                  <>
                    <div className="flex gap-2">
                      <select
                        aria-label={ui("Расчёт", "Calculation", "计算")}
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
                              {courseLabel(v, locale)}
                            </option>
                          ))}
                      </select>
                      {(numericOps.includes(m.op) ||
                        m.op === "countDistinct" ||
                        m.op === "leaders") && (
                        <select
                          aria-label={ui(
                            "Поле расчёта",
                            "Calculation field",
                            "计算字段",
                          )}
                          className={input}
                          value={m.field}
                          onChange={(e) => update({ field: e.target.value })}
                        >
                          {fields.map((c) => (
                            <option key={c.name} value={c.name}>
                              {registryLabel(c.name, locale)}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <Filters
                      cols={cols}
                      label={
                        m.op === "share"
                          ? ui("Знаменатель", "Denominator", "分母")
                          : ui("Выборка", "Sample", "样本")
                      }
                      list={m.base}
                      set={(base) => update({ base })}
                    />
                    {(m.op === "share" || m.op === "rank") && (
                      <Filters
                        cols={cols}
                        label={
                          m.op === "rank"
                            ? ui(
                                "Запись для определения места",
                                "Record to rank",
                                "待排名记录",
                              )
                            : ui(
                                "Числитель внутри выборки",
                                "Numerator within the sample",
                                "样本内的分子",
                              )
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
            {ui("Добавить показатель", "Add metric", "添加指标")}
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
                    {ui("Показатель", "Metric", "指标")}{" "}
                    {d.metrics.length + i + 1}{" "}
                    {ui("· Формула", "· Formula", "· 公式")}
                  </h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={ui(
                      "Удалить формулу",
                      "Remove formula",
                      "删除公式",
                    )}
                    onClick={() =>
                      edit({ formulas: d.formulas.filter((_, j) => j !== i) })
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
                <select
                  aria-label={ui("Операция", "Operation", "运算")}
                  className={input}
                  value={f.op}
                  onChange={(e) => patch({ op: e.target.value as typeof f.op })}
                >
                  {Object.entries(arithmetic)
                    .filter(([op]) => op === "sum" || op === "difference")
                    .map(([k, v]) => (
                      <option value={k} key={k}>
                        {courseLabel(v, locale)}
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
                            ? ui(
                                "Первый показатель",
                                "First metric",
                                "第一个指标",
                              )
                            : ui(
                                "Второй показатель",
                                "Second metric",
                                "第二个指标",
                              )
                        }
                        className={input}
                        value={f[key]}
                        onChange={(e) =>
                          patch({ [key]: Number(e.target.value) })
                        }
                      >
                        {d.metrics.map((m, j) => (
                          <option value={j} key={j}>
                            № {j + 1} · {courseLabel(tables[m.source], locale)}{" "}
                            · {courseLabel(ops[m.op], locale)}{" "}
                            {registryLabel(m.field, locale)}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                  {f.op === "percent" && <span>×100</span>}
                </div>
                {f.left === f.right && (
                  <p className="text-destructive text-sm">
                    {ui(
                      "Выберите два разных показателя.",
                      "Choose two different metrics.",
                      "请选择两个不同的指标。",
                    )}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {ui(
                    "Расчёт по ответам, округлённым до сотых. При делении на ноль правильный ответ — «н/д».",
                    "Use answers rounded to two decimal places. For division by zero the correct answer is “N/A”.",
                    "使用保留两位小数的答案计算。除数为零时，正确答案是“不适用”。",
                  )}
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
              {ui("Добавить формулу", "Add formula", "添加公式")}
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
                {ui(
                  "Добавить три вопроса по личному Катариуму",
                  "Add three questions on each student’s variant",
                  "添加三道针对个人版本的问题",
                )}
                <br />
                <span className="text-muted-foreground">
                  {ui(
                    "Число состоящих в браке, число родителей и сумма детей помогают различать ответы студентов.",
                    "The number of married people, parents and children helps distinguish students’ answers.",
                    "已婚人数、父母人数和子女总数可帮助区分学生的答案。",
                  )}
                </span>
              </span>
            </label>
          )}
          {preview && !!d.metrics.length && (
            <>
              <p className="text-sm font-medium">
                {ui(
                  "Проверено по данным на",
                  "Checked using data as of",
                  "已按此日期的数据核对",
                )}{" "}
                {dataDate(preview.day)}
              </p>
              <Results data={preview} />
            </>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {courseLabel(error, locale)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => submit("draft")}>
          {ui("Сохранить черновик", "Save draft", "保存草稿")}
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
            {ui("Проверить расчёты", "Check calculations", "核对计算结果")}
          </Button>
        )}
        <Button
          disabled={(!!d.metrics.length && !preview) || busy}
          onClick={() => submit("save")}
        >
          <Save />
          {ui("Сохранить в банк", "Save to assignment bank", "保存到题库")}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {d.metrics.length
          ? ui(
              "Проверьте расчёты перед сохранением. ",
              "Check the calculations before saving. ",
              "保存前请核对计算结果。 ",
            )
          : ""}
        {ui(
          "Группа получит задание только после выдачи.",
          "The group will see the assignment only when you release it.",
          "布置后小组才能看到作业。",
        )}
      </p>
    </fieldset>
  );
}
