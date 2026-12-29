"use client";
import { registryLabel } from "@/lib/registry-label";
import { courseLabel } from "@/lib/course-labels";
import { useUiText } from "@/hooks/use-ui-text";

import { calendarLabel, courseDate } from "@/lib/course-calendar";
import { ReviewSources, type Archive, type ReviewData } from "./review-sources";
import { CourseDate } from "@/components/features/course-date";
import { workState, statusText } from "@/lib/gradebook";
import { formats, maxBytes, type HomeworkFile } from "@/lib/homework-files";
import { isSourceTable } from "@/lib/my-data";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  isResearch,
  researchHint,
  tables,
  type Table,
} from "@/lib/homework-builder";
import {
  StudentDashboard,
  defaults,
  type Enrollment,
} from "./student-dashboard";
import type { Preview } from "@/lib/homework-builder";
import { AssignmentBank } from "./assignment-bank";
import { AnswerKey, answerText, TaskGuide } from "./answer-guide";
import { Builder, Results } from "./builder";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Eye,
  FileText,
  ListChecks,
  Pencil,
  Users,
  Table2,
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  Download,
  Plus,
  RefreshCw,
  Send,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDictionary } from "@/hooks/use-dictionary";
import {
  eligibility,
  releaseGate,
  languageLabel,
  type CatalogSpec as Spec,
} from "@/lib/homework-catalog";
type Evidence = {
  table: Table;
  row: number;
  record: Record<string, string | string[] | number | null>;
};
type Attempt = {
  data_version?: string | null;
  files?: HomeworkFile[];
  evidence?: Evidence[];
  state: "draft" | "submitted" | "returned" | "graded";
  attempt: number;
  revision: number;
  answers: string[];
  method: string;
  analysis: string;
  grade: number | null;
  comment: string;
  submitted_at: string;
  late: boolean;
  reviewed_at: string | null;
};
type Student = {
  dataVersion?: string | null;
  assignment: string;
  variant: number;
  login: string;
  locked?: boolean;
  unavailable?: boolean;
  paused?: boolean;
  history: Attempt[];
};
export type Work = {
  archive?: { first: number; last: number; origin: string };
  optional?: boolean;
  group_id: string;
  id: string;
  name: string;
  term: string;
  spec: Spec;
  students: Student[];
  note: string;
  overdue: boolean;
  due_at: string;
};
type Group = {
  id: string;
  name: string;
  term: string;
  day: number;
  version: number;
  today: string;
  origin: string;
  starts: string;
  ends: string;
};
type Info = {
  enrollments?: Enrollment[];
  login?: string;
  works: Work[];
  groups: Group[];
  bank: Spec[];
  teacher: boolean;
  active: string | null;
};
type Key = ReviewData & {
  card?: {
    work: string;
    assignment: string;
    variant: number;
    spec: Spec;
    due_at: string;
    note: string;
    attempts: Attempt[];
    country?: Archive;
    version?: string;
  };
};
function ReviewFacts({ result }: { result: Key }) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "en" ? en : locale === "zh" ? zh : ru;
  if (!result.evidence)
    return (
      <>
        {result.facts?.map((fact, i) => (
          <p className="break-words text-sm mt-2" key={i}>
            {fact}
          </p>
        ))}
        {result.market?.map((day) => (
          <details
            className="rounded-lg bg-background border p-3 mt-2 text-sm"
            data-market-date={day.date}
            id={
              result.card
                ? "source-" +
                  result.card.version +
                  "-" +
                  day.date +
                  "-" +
                  day.revision
                : undefined
            }
            key={day.date}
          >
            <summary className="cursor-pointer">
              {t("Архив вакансий", "Vacancy archive", "招聘档案")} ·{" "}
              {calendarLabel(day.date, locale)} · {day.denominator}
            </summary>
            <div className="max-h-72 overflow-auto mt-2">
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th>№</th>
                    <th>{t("Работодатель", "Employer", "雇主")}</th>
                    <th>{t("Вакансия", "Position", "岗位")}</th>
                    <th>KAT</th>
                  </tr>
                </thead>
                <tbody>
                  {day.listings.map((row) => (
                    <tr
                      className="border-t [&>td]:p-2"
                      key={row.id}
                      data-offer={row.id}
                    >
                      <td>{row.id.slice(0, 8)}</td>
                      <td>{row.employer}</td>
                      <td>{row.title}</td>
                      <td className="whitespace-nowrap">
                        {row.salary_min.toLocaleString(locale)} –{" "}
                        {row.salary_max.toLocaleString(locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        ))}
      </>
    );
  return result.evidence.map(({ status, limit, sources }) => (
    <div
      key={sources[0].id}
      data-review-fact=""
      className="border-t mt-3 pt-3 space-y-2 text-sm"
    >
      <p className="font-medium">{status}</p>
      <p className="text-muted-foreground">{limit}</p>
      {sources.map((s) => (
        <details
          key={s.revision}
          data-source={s.id}
          data-revision={s.revision}
          id={
            result.card
              ? "source-" + result.card.version + "-" + s.revision
              : undefined
          }
          className="rounded-lg bg-background border p-3"
        >
          <summary className="cursor-pointer">
            <time dateTime={s.date}>
              {calendarLabel(s.date, locale)} {s.clock}
            </time>
            {" · "}
            {registryLabel(s.author.name, locale)}
            {" · "}
            {s.title}
          </summary>
          <p className="mt-3 text-muted-foreground">
            {[s.author.role, s.author.party]
              .map((v) => registryLabel(v ?? "", locale))
              .filter(Boolean)
              .join(" · ")}
            {s.author.politician && (
              <>
                {" · "}
                <Link
                  className="underline"
                  target="_blank"
                  href={"/" + locale + "/politics/persons/" + s.author.id}
                >
                  {t("Карточка политика", "Political profile", "政治人物档案")}
                </Link>
              </>
            )}
          </p>
          <blockquote className="my-3 whitespace-pre-line">{s.text}</blockquote>
          <p className="text-xs text-muted-foreground">
            {s.id} · {t("Редакция", "Revision", "版本")}{" "}
            {s.revision.slice(0, 12)}
          </p>
        </details>
      ))}
    </div>
  ));
}
type Execute = (data: object, message: string, files?: File[]) => Promise<void>;
const panel = "rounded-2xl border bg-card p-6 space-y-5";
const control =
  "block mt-2 w-full rounded-lg bg-background border px-3 py-2 text-sm";
const date = (s: string, locale: string) =>
  new Date(s).toLocaleString(locale, {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Moscow",
  });
const names = {
  draft: "Черновик",
  submitted: "На проверке",
  returned: "На доработке",
  graded: "Проверено",
};
function Status({ s, w }: { s: Student; w: Work }) {
  const { locale } = useDictionary();
  const tr = useUiText();
  if (s.unavailable)
    return (
      <span>
        {tr("Временно недоступно", "Temporarily unavailable", "暂时不可用")}
      </span>
    );
  if (s.locked)
    return <span>{tr("Не открыто", "Not released yet", "尚未开放")}</span>;
  const last = s.history[0],
    late = last?.submitted_at ? last.late : w.overdue && !s.paused;
  return (
    <div className="flex flex-wrap gap-2 items-center text-xs">
      <span
        className={
          "rounded-full px-3 py-1.5 font-medium " +
          ({
            graded: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
            submitted: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
            returned: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
            draft: "bg-muted",
          }[last ? workState(last) : "draft"] ?? "bg-muted")
        }
      >
        {last
          ? locale === "ru"
            ? names[workState(last)]
            : statusText(workState(last), locale)
          : tr("Не сдано", "Not submitted", "未提交")}
        {last?.state === "graded" ? " · " + last.grade + "/10" : ""}
      </span>
      {late && (
        <span className="text-destructive">
          {last?.submitted_at
            ? tr("Сдано позже срока", "Submitted late", "已逾期提交")
            : tr("Срок прошёл", "Past due", "已过截止日期")}
        </span>
      )}
    </div>
  );
}
function Instructions({
  origin,
  spec,
  note,
  edit,
}: {
  spec: Spec;
  origin?: string;
  note?: string;
  edit?: () => void;
}) {
  const ui = useUiText();

  const { locale } = useDictionary();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="min-w-0 flex-1 basis-64 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">
          {spec.title || ui("Без названия", "Untitled", "未命名")}
        </h2>
        {edit && (
          <Button type="button" size="sm" variant="outline" onClick={edit}>
            <Pencil />
            {spec.draft
              ? ui("Продолжить черновик", "Continue draft", "继续编辑草稿")
              : ui("Изменить копию", "Edit a copy", "编辑副本")}
          </Button>
        )}
      </div>
      {spec.originalLanguage && (
        <p className="text-sm text-muted-foreground">
          {languageLabel(spec.originalLanguage, locale)}
        </p>
      )}
      {spec.firstDay && spec.lastDay && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {origin && spec.lastDay > 1 && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1">
              <CalendarDays className="size-3.5" />
              {locale === "ru"
                ? "Данные за "
                : locale === "en"
                  ? "Data for "
                  : "资料日期 "}
              {calendarLabel(courseDate(origin, spec.firstDay), locale)}
              {spec.lastDay !== spec.firstDay &&
                " — " + calendarLabel(courseDate(origin, spec.lastDay), locale)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-md bg-teal-600/10 px-2.5 py-1 text-teal-800 dark:text-teal-300">
            {spec.submissionMode === "single_pdf" ? (
              <FileText className="size-3.5" />
            ) : (
              <ListChecks className="size-3.5" />
            )}
            {spec.submissionMode === "single_pdf"
              ? locale === "zh"
                ? "一份 PDF"
                : locale === "en"
                  ? "One PDF"
                  : "Один PDF"
              : locale === "zh"
                ? "填写答案"
                : locale === "en"
                  ? "Answer fields"
                  : "Поля ответа"}
          </span>
        </div>
      )}
      {spec.intro && (
        <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
          <b>
            {ui(
              "Задача по реестру политиков №",
              "Politicians register exercise No.",
              "政治人物名册练习编号",
            )}{" "}
            {spec.intro}
          </b>
          <p>
            {ui(
              "Одна строка CSV соответствует человеку. В списках разделитель «|». В пределах каждой выборки считайте человека один раз. Для пустого знаменателя введите «н/д».",
              "Each CSV row represents one person. Lists use the vertical bar as a separator. Count each person only once per sample. If the denominator is zero, enter “N/A”.",
              "CSV 每行代表一人。列表使用竖线分隔。每个样本中每人只计算一次。分母为零时输入“不适用”。",
            )}
          </p>
          {spec.fields.some((f) => f.flag) && (
            <p>
              {ui(
                "Выберите «Да» для каждой организации, которая подходит под условие, и «Нет» для остальных. При равенстве отметьте всех лидеров.",
                "Select Yes for every organization that meets the condition and No for the rest. Include all tied leaders.",
                "符合条件的机构选“是”，其余选“否”。如有并列，请选出所有并列第一的机构。",
              )}
            </p>
          )}
          <p>
            {ui(
              "Последние три показателя рассчитайте по всем политикам своего варианта.",
              "Calculate the last three metrics using all politicians in your variant.",
              "请用您版本中的所有政治人物计算最后三项指标。",
            )}
          </p>
        </div>
      )}
      {spec.researchVersion === 1 && (
        <section className="space-y-1 rounded-xl bg-muted/50 p-4 text-sm">
          <h3 className="font-semibold">
            {ui("Данные исследования ·", "Research data ·", "研究数据 ·")}{" "}
            <CourseDate
              day={spec.worldDay!}
              lang={locale}
              prefix={ui("учебный день", "course day", "课程日")}
            />
          </h3>
          {spec.tables
            ?.filter(isSourceTable)
            .filter(isResearch)
            .map((t) => (
              <p key={t}>
                <b>{courseLabel(tables[t], locale)}.</b>{" "}
                {researchHint(t, locale)}
              </p>
            ))}
          <p>
            {ui(
              "Используйте источники своего варианта на указанную дату. Сопоставьте записи самостоятельно.",
              "Use the sources for your variant on the specified date. Compare the records yourself.",
              "请使用指定日期您版本中的资料，独立对照记录。",
            )}
          </p>
        </section>
      )}
      {spec.personnelVersion === 1 && !spec.researchVersion && (
        <p className="text-sm font-medium">
          {ui(
            "Состав правительства зафиксирован на",
            "Government composition as of",
            "政府成员名单截至",
          )}{" "}
          <CourseDate
            day={spec.worldDay!}
            lang={locale}
            prefix={ui("учебный день", "course day", "课程日")}
          />
          {ui(
            ". Для расчётов используйте выгрузку этого задания.",
            ". Use this assignment’s export for calculations.",
            "。请使用本作业导出的数据进行计算。",
          )}
        </p>
      )}
      <TaskGuide spec={spec} />
      {note && (
        <p className="border-l-2 pl-4 whitespace-pre-wrap break-words">
          {note}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        {spec.submissionMode === "single_pdf" ? null : spec.source ? (
          <>
            {spec.source}{" "}
            {ui(
              "· Используйте данные задания.",
              "· Use the assignment data.",
              "· 请使用本作业数据。",
            )}{" "}
            {!!spec.formulas &&
              ui(
                "В формулах используйте ответы на указанные вопросы, округлённые до сотых. При делении на ноль или пропуске в формуле укажите «н/д».",
                "Use the specified answers rounded to two decimal places in formulas. For division by zero or missing values enter “N/A”.",
                "公式中使用指定答案并保留两位小数。除数为零或数值缺失时输入“不适用”。",
              )}{" "}
            {spec.tables?.some(
              (t) => t === "partyMembers" || t === "ministryMembers",
            ) &&
              ui(
                "В таблицах со знаком × одна строка соответствует одному действующему членству.",
                "In tables marked ×, each row represents one active membership.",
                "标有 × 的表格中，每行代表一条有效成员关系。",
              )}{" "}
            {ui(
              "Условия объединяются по «и». В списках «=» означает наличие значения. Пропуски исключайте из числовых расчётов. При пустой выборке количество равно 0, для неопределённых долей и числовых расчётов введите «н/д». Округляйте итог до сотых.",
              "All conditions must hold. In lists, “=” means the list contains the value. Exclude missing numeric values. An empty sample has a count of 0. For undefined shares and numeric results, enter “N/A”. Round to two decimal places.",
              "所有条件需同时满足。列表中“=”表示包含该值。数值计算忽略缺失值。空样本的计数为 0。比例或数值无法计算时输入“不适用”。结果保留两位小数。",
            )}{" "}
            {spec.controls &&
              ui(
                "Контрольные вопросы относятся ко всем политикам личного Катариума.",
                "Check questions cover all politicians in your version of Catarium.",
                "核对题涵盖您版本中的所有政治人物。",
              )}
          </>
        ) : (
          <>
            {ui(
              "Используйте всех политиков своего варианта. Для каждой доли делите на размер соответствующей группы. Округляйте проценты и среднее в конце до двух знаков.",
              "Include all politicians in your variant. Divide each count by its group size. Round final percentages and averages to two decimal places.",
              "请使用您版本中的所有政治人物。计算占比时除以相应组的人数。最终百分比和平均值保留两位小数。",
            )}
          </>
        )}{" "}
      </p>
    </div>
  );
}
function IntroPreview({ task, group }: { task: Spec; group: string }) {
  const ui = useUiText();

  const [data, show] = useState<Preview>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  async function preview() {
    wait(true);
    fail(false);
    try {
      const r = await fetch(
        "/api/homework?" + new URLSearchParams({ intro: task.id, group }),
      );
      if (!r.ok) throw Error();
      show(await r.json());
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => (data ? show(undefined) : preview())}
      >
        {data
          ? ui("Скрыть ответы", "Hide answers", "隐藏答案")
          : busy
            ? ui("Вычисление…", "Calculating…", "正在计算…")
            : ui(
                "Проверить варианты группы",
                "Check group variants",
                "检查小组版本",
              )}
      </Button>
      {error && (
        <p role="alert">
          {ui(
            "Не удалось рассчитать ответы для группы",
            "Could not calculate answers for this group",
            "无法计算该小组的答案",
          )}
        </p>
      )}
      {data && <Results data={data} fields={task.fields} />}
    </div>
  );
}
type ReleasePreview = {
  group: string;
  recipients: number;
  due: string;
  assignment: string;
  previewId: string;
  members: { assignment: string; login: string; variant: number }[];
  student: { spec: Spec; note: string };
  review: Key & { labels: string[] };
  versions: { day: number; template: string };
  requestId: string;
  selection: string;
};
type PublishMode = "bank" | "new" | "copy";
function Publish({
  info,
  mode,
  modeSet,
  reload,
  group,
  busy,
}: {
  info: Info;
  mode: PublishMode;
  modeSet: (mode: PublishMode) => void;
  reload: (next: Info) => void;
  group: string;
  busy: boolean;
}) {
  const ui = useUiText();

  const panel = useRef<HTMLDivElement>(null);
  const [bankVersion, refreshBank] = useState(0);
  const [choice, chooseItem] = useState(info.bank[0]),
    [groupId, select] = useState(group);
  const [due, setDue] = useState(choice.suggestedDue ?? "");
  const current = info.groups.find((g) => g.id === groupId) ?? info.groups[0];
  const today = current.today;
  const { locale } = useDictionary();
  const tr = (ru: string, en: string, zh: string) =>
    locale === "zh" ? zh : locale === "en" ? en : ru;
  const blocked = eligibility(
    choice,
    current.day,
    current.version,
    current.origin,
    locale,
  )[0];
  function choose(item: Spec) {
    if (mode === "bank" && item.id === choice.id) return;
    invalidate();
    chooseItem(item);
    setDue(item.suggestedDue ?? "");
  }
  const selection = current.id + ":" + choice.id;
  const previousPanel = useRef(mode + selection);
  useEffect(() => {
    const first = previousPanel.current === mode + selection;
    previousPanel.current = mode + selection;
    const target = panel.current;
    if (!target || (first && mode === "bank")) return;
    const rect = target.getBoundingClientRect();
    const list = target.previousElementSibling?.getBoundingClientRect();
    if (rect.top < 0 || (list && rect.top >= list.bottom)) {
      target.scrollIntoView({ block: "start" });
    }
  }, [mode, selection]);
  function editAssignment(next: PublishMode) {
    invalidate();
    modeSet(next);
  }
  const [result, setResult] = useState<ReleasePreview>();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState("");
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const generation = useRef(0);
  const viewed = result?.selection === selection ? result : undefined;
  const previewPanel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (viewed) previewPanel.current?.focus({ preventScroll: true });
    if (viewed) previewPanel.current?.scrollIntoView({ block: "start" });
  }, [viewed]);
  function invalidate() {
    generation.current++;
    setResult(undefined);
    setProblem("");
    setPending(false);
  }
  async function preview(form: HTMLFormElement, assignment?: string) {
    const data = new FormData(form);
    const token = ++generation.current;
    setProblem("");
    setPending(true);
    setResult(undefined);
    try {
      const r = await fetch("/api/homework/preview?locale=" + locale, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          group: current.id,
          template: choice.id,
          templateVersion: choice.templateVersion,
          assignment,
          due: data.get("due"),
          note: data.get("note"),
        }),
      });
      const response = await r.json();
      if (!r.ok) throw Error(response.error);
      if (generation.current === token)
        setResult({ ...response, selection, requestId: crypto.randomUUID() });
    } catch (e) {
      if (generation.current === token)
        setProblem(
          e instanceof Error
            ? e.message
            : tr("Ошибка связи", "Connection failed", "连接失败"),
        );
    } finally {
      if (generation.current === token) setPending(false);
    }
  }
  async function confirmRelease(v: ReleasePreview) {
    if (pending || busy || choice.pendingRelease) return;
    const key = selection + ":" + v.due;
    const status = (text: string) =>
      setStatuses((previous) => ({
        ...previous,
        [key]: choice.title + " · " + v.due + " · " + text,
      }));
    setProblem("");
    setPending(true);
    try {
      const response = await fetch("/api/homework?locale=" + locale, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          group: current.id,
          template: choice.id,
          templateVersion: choice.templateVersion,
          due: v.due,
          note: v.student.note,
          previewId: v.previewId,
          requestId: v.requestId,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409) setResult(undefined);
        throw Error(data.error);
      }
      status(tr("Выдано", "Published", "已发布") + " · " + data.recipients);
      setResult(undefined);
      try {
        reload(await load());
      } catch {
        setProblem(
          tr(
            "Задание выдано. Обновите список.",
            "Published. Refresh the list.",
            "已发布，请刷新列表。",
          ),
        );
      }
    } catch (e) {
      const message =
        e instanceof Error
          ? e.message
          : tr("Ошибка связи", "Connection failed", "连接失败");
      status(message);
      setProblem(message);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(16rem,29%)_minmax(0,1fr)] @3xl:gap-5">
        <AssignmentBank
          key={"bank-" + bankVersion}
          bank={info.bank}
          selected={mode === "bank" ? choice : undefined}
          onChoose={(item) => {
            choose(item);
            modeSet("bank");
          }}
          onCreate={() => editAssignment("new")}
          busy={busy}
          creating={mode === "new"}
        />
        <div ref={panel} className="min-w-0 w-full scroll-mt-4">
          <Button
            className="mb-2 @2xl:hidden"
            size="sm"
            variant="outline"
            onClick={() =>
              panel.current?.previousElementSibling?.scrollIntoView({
                block: "start",
              })
            }
          >
            <ArrowLeft />
            {ui("К банку заданий", "Back to assignment bank", "返回题库")}
          </Button>
          {mode !== "bank" ? (
            <Builder
              key={mode}
              cancel={() => editAssignment("bank")}
              groups={info.groups}
              group={current.id}
              select={select}
              template={mode === "copy" ? choice : undefined}
              saved={async (id) => {
                const next = await load();
                const item = next.bank.find((t) => t.id === id);
                if (!item)
                  throw Error(
                    ui(
                      "Обновите банк заданий",
                      "Refresh assignment bank",
                      "刷新题库",
                    ),
                  );
                reload(next);
                choose(item);
                modeSet("bank");
                refreshBank((v) => v + 1);
              }}
            />
          ) : (
            <form
              key={selection}
              className="min-w-0 overflow-hidden rounded-2xl border bg-card"
              aria-label={ui("Выдача задания", "Assign work", "布置作业")}
              onSubmit={(e) => {
                e.preventDefault();
                if (!pending && !blocked) void preview(e.currentTarget);
              }}
            >
              <div className="space-y-4 p-4 @3xl:p-6">
                {choice.intro === 3 && (
                  <label className="text-sm block">
                    {ui(
                      "Партия для задачи № 3",
                      "Party for exercise 3",
                      "第 3 题的政党",
                    )}
                    <select
                      value={choice.id}
                      className={control}
                      onChange={(e) =>
                        choose(info.bank.find((t) => t.id === e.target.value)!)
                      }
                    >
                      {info.bank
                        .filter((t) => t.intro === 3)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {registryLabel(t.party ?? "", locale)}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <div
                  data-version={choice.templateVersion}
                  data-first={choice.firstDay}
                  data-last={choice.lastDay}
                  data-mode={choice.submissionMode}
                >
                  <Instructions
                    spec={choice}
                    origin={current.origin}
                    edit={() => editAssignment("copy")}
                  />
                </div>
                {(!!choice.facts?.length ||
                  (choice.submissionMode === "single_pdf" &&
                    !!choice.fields.length)) && (
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium">
                      {ui(
                        "Проверка преподавателя",
                        "Instructor review",
                        "教师核对",
                      )}
                    </summary>
                    {choice.submissionMode === "single_pdf" &&
                      choice.fields.map((f, i) => (
                        <p className="mt-2" key={i}>
                          {f.label}
                        </p>
                      ))}
                    {choice.facts?.map((f, i) => (
                      <div
                        key={i}
                        className="mt-3 rounded-lg bg-muted p-3 break-words"
                      >
                        <b>{f.statement}</b>
                        <p>{f.source}</p>
                        <p>{f.explanation}</p>
                      </div>
                    ))}
                  </details>
                )}
                {choice.submissionMode !== "single_pdf" &&
                  !!choice.fields.length && (
                    <details className="group rounded-lg border text-sm">
                      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-muted/60">
                        <ListChecks className="size-4 text-muted-foreground" />
                        {ui(
                          "Поля ответа студента",
                          "Student answer fields",
                          "学生答题栏",
                        )}
                        <span className="rounded-md bg-muted px-2 text-xs leading-5 tabular-nums">
                          {choice.fields.length}
                        </span>
                        <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
                      </summary>
                      <ol className="grid list-decimal gap-x-7 gap-y-2 border-t py-3 pr-3 pl-9 marker:text-muted-foreground @4xl:grid-cols-2">
                        {choice.fields.map((f, i) => (
                          <li key={i} className="[overflow-wrap:anywhere]">
                            {f.label}
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
              </div>
              <div className="space-y-4 border-t p-4 @3xl:p-6">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Users className="size-4 text-muted-foreground" />
                  {ui(
                    "Группа и срок сдачи",
                    "Group and deadline",
                    "小组与截止日期",
                  )}
                </h3>
                <div className="grid items-end gap-3 text-sm @2xl:grid-cols-[minmax(0,1.6fr)_minmax(9.5rem,1fr)] @3xl:gap-4">
                  <label className="min-w-0">
                    {ui("Группа", "Group", "小组")}
                    <select
                      className={control + " h-11 py-2"}
                      title={current.name + " · " + current.term}
                      value={current.id}
                      onChange={(e) => {
                        invalidate();
                        setDue(choice.suggestedDue ?? "");
                        select(e.target.value);
                      }}
                    >
                      {info.groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                          {info.groups.length > 1 ? " · " + g.term : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="min-w-0">
                    {ui(
                      "Сдать до 23:59 МСК",
                      "Due by 23:59 MSK",
                      "截止时间为莫斯科时间 23:59",
                    )}
                    <input
                      type="date"
                      key={current.id + choice.id}
                      value={due}
                      required
                      name="due"
                      onChange={(e) => {
                        invalidate();
                        setDue(e.target.value);
                      }}
                      className={control + " h-11 py-[calc(0.75rem-1px)]"}
                      min={current.starts > today ? current.starts : today}
                      max={current.ends}
                    />
                  </label>
                </div>
                {choice.intro && (
                  <IntroPreview
                    key={choice.id + current.id}
                    task={choice}
                    group={current.id}
                  />
                )}
                <label className="block text-sm">
                  {ui(
                    "Дополнительные указания",
                    "Additional instructions",
                    "补充说明",
                  )}{" "}
                  <span className="text-muted-foreground">
                    {ui("· необязательно", "· optional", "· 可选")}
                  </span>
                  <textarea
                    className={control}
                    maxLength={2000}
                    rows={2}
                    name="note"
                    onChange={invalidate}
                    key={choice.id}
                    placeholder={ui(
                      "Например, сравните результаты с предыдущей работой",
                      "For example, compare results with your previous assignment",
                      "例如，与上一次作业结果对比",
                    )}
                  />
                </label>
                {blocked && (
                  <p className="text-sm text-muted-foreground">
                    {courseLabel(blocked, locale)}
                  </p>
                )}
              </div>
              <div className="space-y-4 border-t bg-muted/20 px-4 py-4 @3xl:px-6">
                {problem && (
                  <p role="alert" className="text-destructive">
                    {courseLabel(problem, locale)}
                  </p>
                )}
                {viewed && (
                  <section
                    ref={previewPanel}
                    tabIndex={-1}
                    className="scroll-mt-16 space-y-4 outline-none"
                    aria-label={tr("Предпросмотр", "Preview", "预览")}
                  >
                    <label className="block text-sm">
                      {tr("Вариант для просмотра", "Preview as", "预览学生")}
                      <select
                        className={control}
                        disabled={pending}
                        value={viewed.assignment}
                        onChange={(e) =>
                          void preview(
                            e.currentTarget.form!,
                            e.currentTarget.value,
                          )
                        }
                      >
                        {viewed.members.map((m) => (
                          <option key={m.assignment} value={m.assignment}>
                            {m.login} · {String(m.variant).padStart(3, "0")}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div
                      className="border rounded-xl p-4 space-y-3"
                      data-student-preview=""
                    >
                      <h3 className="font-medium">
                        {tr("Вид студента", "Student view", "学生视图")}
                      </h3>
                      <Instructions
                        origin={current.origin}
                        spec={viewed.student.spec}
                        note={viewed.student.note}
                      />
                      {viewed.student.spec.fields.map((f, i) => (
                        <p key={i}>{f.label}</p>
                      ))}
                    </div>
                    <div
                      className="bg-muted rounded-xl p-4 space-y-2 text-sm"
                      data-review-preview=""
                    >
                      <h3 className="font-medium">
                        {tr(
                          "Только для преподавателя",
                          "Teacher only",
                          "仅教师可见",
                        )}
                      </h3>
                      <AnswerKey
                        spec={viewed.student.spec}
                        result={viewed.review}
                      />
                      <ReviewFacts result={viewed.review} />
                    </div>
                    <p
                      className="rounded-lg border border-teal-600/30 bg-teal-600/10 p-3 text-sm font-medium"
                      data-confirm-group=""
                    >
                      <CheckCircle2 className="mr-2 inline size-4 text-teal-700 dark:text-teal-300" />
                      {tr(
                        "Задание получит вся группа",
                        "The whole group will receive this assignment",
                        "将向整个班级发布",
                      )}{" "}
                      {viewed.group} ·{" "}
                      {tr("Получателей", "Recipients", "接收人数")}{" "}
                      {viewed.recipients} ·{" "}
                      {tr("Срок сдачи", "Due", "截止日期")} {viewed.due} 23:59{" "}
                      {tr("МСК", "MSK", "莫斯科时间")}
                    </p>
                  </section>
                )}
                {choice.pendingRelease && (
                  <p className="text-sm text-muted-foreground">
                    {tr(
                      releaseGate,
                      "Publishing requires saved student data.",
                      "保存学生数据后才能发布。",
                    )}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-end gap-3">
                  {!viewed &&
                    !blocked &&
                    !choice.pendingRelease &&
                    !problem && (
                      <p
                        role="status"
                        className="mr-auto min-w-0 flex-1 basis-48 text-sm text-muted-foreground"
                      >
                        {pending
                          ? ui(
                              "Готовим предпросмотр…",
                              "Preparing preview…",
                              "正在准备预览…",
                            )
                          : due
                            ? ui(
                                "Перед выдачей проверьте задание в предпросмотре.",
                                "Check the preview before assigning this work.",
                                "布置前请检查预览。",
                              )
                            : ui(
                                "Укажите срок сдачи и откройте предпросмотр.",
                                "Set a deadline and open the preview.",
                                "请设置截止日期并打开预览。",
                              )}
                      </p>
                    )}
                  <div className="flex flex-wrap items-center gap-3 max-[420px]:w-full max-[420px]:[&>button]:w-full">
                    <Button
                      type="submit"
                      className="h-10"
                      variant={viewed ? "outline" : "default"}
                      disabled={busy || pending || !!blocked}
                    >
                      <Eye />
                      {tr("Предпросмотр", "Preview", "预览")}
                    </Button>
                    <Button
                      type="button"
                      variant={viewed ? "default" : "outline"}
                      className="h-10"
                      disabled={
                        !viewed ||
                        pending ||
                        busy ||
                        !!choice.pendingRelease ||
                        !!blocked
                      }
                      onClick={() => viewed && confirmRelease(viewed)}
                    >
                      <Send />
                      {tr("Выдать группе", "Publish to group", "向班级发布")}
                    </Button>
                  </div>
                </div>
                {Object.entries(statuses)
                  .filter(([k]) => k.startsWith(current.id + ":"))
                  .map(([k, text]) => (
                    <p role="status" key={k} className="text-sm">
                      {text}
                    </p>
                  ))}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
function FileSize({ size }: { size: number }) {
  const { locale } = useDictionary();
  const bytes = locale === "zh" ? "字节" : locale === "en" ? "bytes" : "байт";
  return (
    <span className="text-xs text-muted-foreground whitespace-nowrap">
      {size.toLocaleString(locale)} {bytes}
    </span>
  );
}
function Attachment({ file }: { file: HomeworkFile }) {
  return (
    <a
      href={"/api/homework/file?id=" + file.id}
      download={file.name}
      className="inline-flex min-w-0 items-center gap-2 underline break-all"
    >
      <Download size={16} className="shrink-0" />
      {file.name} <FileSize size={file.size} />
    </a>
  );
}
function TextAnswer({ a }: { a: Attempt }) {
  const { locale } = useDictionary();
  const ui = useUiText();

  return (
    <div className="space-y-3 break-words">
      <h3 className="font-semibold">
        {ui("Метод расчёта", "Method", "计算方法")}
      </h3>
      <p className="whitespace-pre-wrap">{a.method}</p>
      <h3 className="font-semibold">
        {ui("Анализ и выводы", "Analysis and conclusions", "分析与结论")}
      </h3>
      <p className="whitespace-pre-wrap">{a.analysis}</p>
      {a.files?.map((file) => (
        <div key={file.id}>
          <Attachment file={file} />
        </div>
      ))}
      {a.evidence?.map((e) => (
        <details
          key={e.table + e.row}
          className="border rounded-lg p-3 text-sm"
        >
          <summary className="cursor-pointer font-medium">
            {courseLabel(tables[e.table], locale)}{" "}
            {ui("· строка", "· row", "· 行")} {e.row}
          </summary>
          <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2">
            {Object.entries(e.record).map(([k, v]) => (
              <div className="contents" key={k}>
                <dt className="text-muted-foreground">{k}</dt>
                <dd>{Array.isArray(v) ? v.join(", ") || "—" : (v ?? "—")}</dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
    </div>
  );
}
function Feedback({ a }: { a: Attempt }) {
  const tr = useUiText();
  return (
    <div className="rounded-xl bg-muted/60 p-4 space-y-2">
      {a.state === "graded" && (
        <p>
          <strong>
            {tr("Оценка", "Grade", "成绩")} {a.grade}/10
          </strong>
        </p>
      )}
      {a.comment && (
        <p className="whitespace-pre-wrap break-words">
          {tr("Комментарий преподавателя", "Teacher feedback", "教师评语")} ·{" "}
          {a.comment}
        </p>
      )}
    </div>
  );
}
function Solution({
  w,
  a,
  result,
  historical,
}: {
  w: Work;
  a: Attempt;
  result?: Key;
  historical?: boolean;
}) {
  const tr = useUiText();
  const { locale } = useDictionary();
  const report =
    w.spec.submissionMode === "single_pdf" &&
    !a.answers.length &&
    !a.method &&
    !a.analysis;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {tr("Попытка", "Attempt", "提交次数")} {a.attempt} ·{" "}
        {date(a.submitted_at, locale)} {tr("МСК", "MSK", "莫斯科时间")}
        {historical &&
          a.late &&
          " · " + tr("Сдано позже срока", "Submitted late", "逾期提交")}
      </p>
      {report ? (
        a.files?.map((f) => (
          <div key={f.id}>
            <Attachment file={f} />
          </div>
        ))
      ) : (
        <>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="text-muted-foreground">
                <th className="py-2">{tr("Показатель", "Measure", "指标")}</th>
                <th>
                  {result
                    ? tr("Ответ студента", "Student answer", "学生答案")
                    : tr("Ответ", "Answer", "答案")}
                </th>
                {result && (
                  <th>{tr("Правильный ответ", "Reference value", "参考值")}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {w.spec.fields.map((f, i) => (
                <tr className="border-t" key={f.label}>
                  <td className="py-2">{f.label}</td>
                  <td>{answerText(a.answers[i], f.flag, locale)}</td>
                  {result && (
                    <td>{answerText(result.expected[i], f.flag, locale)}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <TextAnswer a={a} />
        </>
      )}
      {["graded", "returned"].includes(a.state) && <Feedback a={a} />}
    </div>
  );
}
function DraftNotice({ s }: { s: Student }) {
  const tr = useUiText();
  const draft = s.history[0];
  if (
    draft?.state !== "draft" ||
    !s.dataVersion ||
    draft.data_version === s.dataVersion
  )
    return null;
  return (
    <p role="status" className="rounded-md border p-3 text-sm">
      {tr(
        "После сохранения черновика материалы обновились. Сверьте ответ с текущими данными задания перед сдачей.",
        "The materials have changed since you saved this draft. Check your answer against the current assignment data before submitting.",
        "保存草稿后，资料已更新。请在提交前根据当前作业资料核对答案。",
      )}
    </p>
  );
}
function ReportUpload({
  w,
  s,
  busy,
  run,
}: {
  w: Work;
  s: Student;
  busy: boolean;
  run: Execute;
}) {
  const tr = useUiText();
  const [file, setFile] = useState<File>();
  const last = s.history[0];
  const saved = last?.state === "draft" ? last.files?.[0] : undefined;
  const feedback =
    last?.state === "returned"
      ? last
      : last?.state === "draft"
        ? s.history[1]
        : undefined;
  const requests = useRef<Partial<Record<"save" | "submit", string>>>({});
  const valid = file
    ? file.size > 0 && file.size <= maxBytes && /\.pdf$/i.test(file.name)
    : !!saved;
  const label = tr("Прикрепить PDF", "Attach PDF", "上传 PDF");
  function send(action: "save" | "submit") {
    if (!valid || busy || (!file && action === "save")) return;
    const requestId = (requests.current[action] ??= crypto.randomUUID());
    void run(
      {
        action,
        requestId,
        work: w.id,
        assignment: s.assignment,
        dataVersion: s.dataVersion,
        attempt: last?.attempt ?? 0,
        revision: last?.revision ?? 0,
        keepFiles: !file && saved ? [saved.id] : [],
        answers: [],
        method: "",
        analysis: "",
        evidence: [],
      },
      action === "save"
        ? tr("Черновик сохранён", "Draft saved", "草稿已保存")
        : tr("Отчёт отправлен преподавателю", "Report submitted", "报告已提交"),
      file ? [file] : [],
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send("submit");
      }}
      className="space-y-3 border-t pt-5"
    >
      <DraftNotice s={s} />
      {feedback?.state === "returned" && <Feedback a={feedback} />}
      {saved && (
        <div className="text-sm space-y-1">
          <p>{tr("Сохранённый черновик", "Saved draft", "已保存的草稿")}</p>
          <Attachment file={saved} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted focus-within:ring-2">
          {file || saved
            ? tr("Заменить PDF", "Replace PDF", "替换 PDF")
            : label}
          <input
            type="file"
            className="sr-only"
            accept=".pdf,application/pdf"
            disabled={busy}
            aria-label={label}
            onChange={(e) => {
              requests.current = {};
              setFile(e.currentTarget.files?.[0]);
              e.currentTarget.value = "";
            }}
          />
        </label>
        <span className="text-sm text-muted-foreground break-all">
          {file ? (
            <>
              {file.name} <FileSize size={file.size} />
            </>
          ) : (
            tr(
              "Один файл до 20 МиБ",
              "One file up to 20 MiB",
              "一个文件，最大 20 MiB",
            )
          )}
        </span>
        <Button
          type="button"
          className="ml-auto"
          variant="outline"
          onClick={() => send("save")}
          disabled={busy || !file || !valid}
        >
          <Save />
          {tr("Сохранить черновик", "Save draft", "保存草稿")}
        </Button>
        <Button type="submit" disabled={busy || !valid}>
          <Send />
          {feedback?.state === "returned"
            ? tr("Сдать повторно", "Resubmit", "重新提交")
            : tr("Сдать работу", "Submit", "提交作业")}
        </Button>
      </div>
      {file && !valid && (
        <p role="alert" className="text-destructive">
          {tr(
            "Выберите непустой PDF до 20 МиБ.",
            "Choose a nonempty PDF up to 20 MB.",
            "请选择不超过 20 MB 的非空 PDF 文件。",
          )}
        </p>
      )}
    </form>
  );
}
function Editor({
  w,
  s,
  busy,
  run,
}: {
  w: Work;
  s: Student;
  busy: boolean;
  run: Execute;
}) {
  const { locale } = useDictionary();
  const ui = useUiText();

  const a = s.history[0];
  const [saved, setSaved] = useState(a?.files ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const oversized =
    [...saved, ...files].reduce((sum, f) => sum + f.size, 0) > maxBytes;
  const returned = a?.state === "returned" ? a : s.history[1];
  const number = a?.state === "draft" ? a.attempt : (a?.attempt ?? 0) + 1;
  function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (oversized) return;
    const data = new FormData(e.currentTarget);
    const submit =
      (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
      "submit";
    void run(
      {
        action: submit ? "submit" : "save",
        work: w.id,
        assignment: s.assignment,
        dataVersion: s.dataVersion,
        attempt: a?.attempt ?? 0,
        revision: a?.revision ?? 0,
        keepFiles: saved.map((f) => f.id),
        answers: data.getAll("answer"),
        method: data.get("method"),
        analysis: data.get("analysis"),
        evidence: data
          .getAll("evidenceRow")
          .flatMap((v, i) =>
            v
              ? [{ row: Number(v), table: data.getAll("evidenceTable")[i] }]
              : [],
          ),
      },
      submit
        ? ui(
            "Работа отправлена преподавателю",
            "Submitted to the instructor",
            "已提交给教师",
          )
        : ui("Черновик сохранён", "Draft saved", "草稿已保存"),
      files,
    );
  }
  return (
    <form onSubmit={send} className="space-y-5">
      <DraftNotice s={s} />
      {returned?.state === "returned" && (
        <div className="space-y-2">
          <h4 className="font-semibold">
            {ui("Замечания к попытке", "Feedback on attempt", "反馈")}{" "}
            {returned.attempt}
          </h4>
          <Feedback a={returned} />
        </div>
      )}
      <h4 className="font-semibold">
        {ui("Попытка", "Attempt", "提交次数")} {number}
        {a?.state === "draft" ? ui(" · Черновик", " · Draft", " · 草稿") : ""}
      </h4>
      <div className="grid items-end gap-4 sm:grid-cols-2">
        {w.spec.fields.map((f, i) => (
          <label key={f.label} className="text-sm">
            {f.label}
            {f.flag ? (
              <select
                required
                name="answer"
                className={control + " h-9 dark:bg-input/30 border-input"}
                defaultValue={registryLabel(a?.answers[i] ?? "", locale)}
              >
                <option value="">{ui("Выберите", "Select", "请选择")}</option>
                <option value="1">{ui("Да", "Yes", "是")}</option>
                <option value="0">{ui("Нет", "No", "否")}</option>
              </select>
            ) : (
              <Input
                className="mt-2"
                inputMode={f.digits ? "decimal" : "numeric"}
                name="answer"
                required
                maxLength={20}
                placeholder={ui(
                  "Введите значение",
                  "Enter a value",
                  "输入数值",
                )}
                defaultValue={registryLabel(a?.answers[i] ?? "", locale)}
              />
            )}
          </label>
        ))}
      </div>
      <label className="block font-medium">
        {ui("Метод расчёта", "Method", "计算方法")}
        <textarea
          className={control}
          name="method"
          rows={3}
          maxLength={4000}
          required
          placeholder={ui(
            "Опишите отбор, формулу и знаменатель",
            "Describe your selection, formula and denominator",
            "说明筛选标准、公式和分母",
          )}
          defaultValue={a?.method}
        />
      </label>
      <label className="block font-medium">
        {ui("Анализ и выводы", "Analysis and conclusions", "分析与结论")}
        <textarea
          name="analysis"
          className={control}
          rows={6}
          maxLength={12000}
          required
          placeholder={ui(
            "Приведите два численных аргумента и укажите ограничение интерпретации",
            "Give two numerical arguments and explain a limitation",
            "给出两条数值依据并说明局限性",
          )}
          defaultValue={a?.analysis}
        />
      </label>
      {w.spec.researchVersion === 1 &&
        w.spec.tables?.some((t) => isSourceTable(t) && isResearch(t)) && (
          <details
            className="rounded-xl border p-4"
            open={!!a?.evidence?.length}
          >
            <summary className="font-semibold cursor-pointer">
              {ui(
                "Источники для выводов",
                "Sources for your conclusions",
                "结论依据",
              )}
            </summary>
            <p className="text-sm text-muted-foreground my-3">
              {ui(
                "Укажите до шести записей. Номер берите из столбца «Номер строки» в CSV. Оставьте лишние поля пустыми. Преподаватель увидит выбранные записи вашего варианта.",
                "Cite up to six records using the row number column in the CSV. Leave unused fields blank. The instructor will see those records from your variant.",
                "可引用最多六条记录。请使用 CSV 中的行号列，未用的栏位留空。教师将看到您版本中所选的记录。",
              )}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select
                    className="min-w-0 grow border rounded-md bg-background p-2 text-sm"
                    name="evidenceTable"
                    aria-label={ui("Источник ", "Source ", "来源 ") + (i + 1)}
                    defaultValue={a?.evidence?.[i]?.table}
                  >
                    {w.spec.tables
                      ?.filter(isSourceTable)
                      .filter(isResearch)
                      .map((t) => (
                        <option value={t} key={t}>
                          {courseLabel(tables[t], locale)}
                        </option>
                      ))}
                  </select>
                  <Input
                    name="evidenceRow"
                    aria-label={
                      ui("Номер строки ", "Row number ", "行号 ") + (i + 1)
                    }
                    placeholder={ui("№ строки", "Row No.", "行号")}
                    type="number"
                    min={1}
                    max={100000}
                    className="w-28"
                    defaultValue={a?.evidence?.[i]?.row}
                  />
                </div>
              ))}
            </div>
          </details>
        )}
      <fieldset disabled={busy} className="space-y-2 min-w-0">
        <legend className="font-medium">
          {ui("Файлы к работе", "Report files", "报告附件")}
        </legend>
        <p className="text-sm text-muted-foreground">
          PDF, DOCX, XLSX, PPTX, ODT, ODS, ODP, CSV, PNG, JPG ·{" "}
          {ui("до 20 МБ в сумме", "20 MB total", "总计不超过 20 MB")}
        </p>
        <label className="inline-flex cursor-pointer rounded-md border px-3 py-2 text-sm font-medium focus-within:ring-2">
          {ui("Прикрепить файлы", "Attach files", "上传文件")}
          <input
            className="sr-only"
            type="file"
            multiple
            accept={formats}
            aria-label={ui("Прикрепить файлы", "Attach files", "上传文件")}
            onChange={(e) => {
              const added = Array.from(e.currentTarget.files ?? []);
              setFiles((prev) => [...prev, ...added]);
              e.currentTarget.value = "";
            }}
          />
        </label>
        {saved.map((file) => (
          <div key={file.id} className="flex items-center gap-3 text-sm">
            <Attachment file={file} />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSaved(saved.filter((f) => f.id !== file.id))}
            >
              {ui("Убрать", "Remove", "移除")}
            </Button>
          </div>
        ))}
        {files.map((file, i) => (
          <div key={i} className="flex items-center gap-3 text-sm">
            <span className="break-all">{file.name}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setFiles(files.filter((_, j) => j !== i))}
            >
              {ui("Убрать", "Remove", "移除")}
            </Button>
          </div>
        ))}
        {oversized && (
          <p role="alert" className="text-destructive">
            {ui(
              "Общий размер файлов превышает 20 МБ.",
              "Files exceed the 20 MB total limit.",
              "文件总大小超过 20 MB。",
            )}
          </p>
        )}
      </fieldset>
      <p className="text-sm text-muted-foreground">
        {ui(
          "После отправки работу можно изменить только по запросу преподавателя.",
          "Once submitted, you can revise your work if the teacher returns it.",
          "提交后，仅可在教师退回后修改。",
        )}
      </p>
      <div className="flex gap-3">
        <Button
          formNoValidate
          value="save"
          disabled={busy || oversized}
          variant="outline"
        >
          <Save />
          {ui("Сохранить черновик", "Save draft", "保存草稿")}
        </Button>
        <Button value="submit" disabled={busy || oversized}>
          <Send />
          {number > 1
            ? ui("Сдать повторно", "Resubmit", "重新提交")
            : ui("Сдать работу", "Submit", "提交作业")}
        </Button>
      </div>
    </form>
  );
}
function Review({
  w,
  s,
  run,
  busy,
}: {
  w: Work;
  s: Student;
  run: Execute;
  busy: boolean;
}) {
  const ui = useUiText();

  const a = s.history[0];

  const [grade, setGrade] = useState(""),
    [comment, set] = useState("");
  const receipt = useRef<{ signature: string; id: string } | null>(null);
  function send(back: boolean) {
    if (busy) return;
    const signature = JSON.stringify([back, back ? null : grade, comment]);
    if (receipt.current?.signature !== signature)
      receipt.current = { signature, id: crypto.randomUUID() };
    void run(
      {
        requestId: receipt.current.id,
        work: w.id,
        assignment: s.assignment,
        attempt: a.attempt,
        revision: a.revision,
        action: back ? "return" : "grade",
        ...(!back && { grade: Number(grade) }),
        comment,
      },
      back
        ? ui(
            "Работа возвращена на доработку",
            "Returned for revision",
            "已退回修改",
          )
        : ui("Оценка опубликована", "Grade published", "成绩已发布"),
    );
  }
  return (
    <div className="space-y-4 border-t pt-5">
      <label className="block max-w-xs font-medium">
        {ui("Оценка из 10", "Grade out of 10", "评分（满分10分）")}
        <select
          className={control}
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
        >
          <option value="">
            {ui("Выберите оценку", "Select grade", "选择成绩")}
          </option>
          {Array.from({ length: 11 }, (_, k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </label>
      <textarea
        className={control}
        aria-label={ui("Комментарий", "Feedback", "评语")}
        rows={3}
        maxLength={4000}
        placeholder={ui(
          "Комментарий студенту. Для возврата объясните, что исправить.",
          "Give feedback. Explain what to change if returning the work.",
          "请填写评语。退回时请说明修改要求。",
        )}
        value={comment}
        onChange={(e) => set(e.target.value)}
      />
      <div className="flex gap-3">
        <Button disabled={busy || grade === ""} onClick={() => send(false)}>
          <ClipboardCheck />
          {ui("Выставить оценку", "Publish grade", "发布成绩")}
        </Button>
        <Button
          disabled={busy || !comment.trim()}
          variant="outline"
          onClick={() => send(true)}
        >
          {ui("На доработку", "Return for revision", "退回修改")}
        </Button>
      </div>
    </div>
  );
}
import { EditionForm } from "./edition-form";
function Detail({
  info,
  w: work,
  s: student,
  run,
  busy,
}: {
  info: Info;
  w: Work;
  s: Student;
  run: Execute;
  busy: boolean;
}) {
  const ui = useUiText();

  const [result, setResult] = useState<Key>();
  const [error, fail] = useState(false);
  const { locale } = useDictionary();
  const teacher = info.teacher;
  const card = result?.card;
  const w = card
    ? {
        ...work,
        spec: { ...card.spec, submissionMode: work.spec.submissionMode },
        due_at: card.due_at,
        note: card.note,
      }
    : work;
  const s = card
    ? { ...student, variant: card.variant, history: card.attempts }
    : student;

  const a = s.history[0];
  useEffect(() => {
    if (!teacher || student.unavailable) return;
    const request = new AbortController();
    fetch(
      "/api/homework?work=" +
        work.id +
        "&assignment=" +
        student.assignment +
        "&locale=" +
        locale,
      { cache: "no-store", signal: request.signal },
    )
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data: Key = await r.json();
        if (
          data.card?.work !== work.id ||
          data.card.assignment !== student.assignment
        )
          throw Error();
        if (!request.signal.aborted) setResult(data);
      })
      .catch(() => {
        if (!request.signal.aborted) fail(true);
      });
    return () => request.abort();
  }, [teacher, work.id, student.assignment, locale, student.unavailable]);
  if (error)
    return (
      <p role="alert">
        {ui(
          "Не удалось загрузить работу. Обновите журнал.",
          "Could not load the assignment. Refresh the gradebook.",
          "无法加载作业，请刷新成绩册。",
        )}
      </p>
    );
  if (teacher && !student.unavailable && !card)
    return (
      <p role="status">
        {ui("Загрузка работы…", "Loading assignment…", "正在加载作业…")}
      </p>
    );
  const sources =
    card?.version && (card.country || result?.market || result?.evidence);
  const editable =
    !teacher &&
    !s.unavailable &&
    s.assignment === info.active &&
    (!a || a.state === "draft" || a.state === "returned");
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">
          {s.login} · {ui("Вариант №", "Variant", "版本")} {s.variant}
        </h3>
        <Status s={s} w={w} />
      </div>
      <Instructions origin={w.archive?.origin} spec={w.spec} note={w.note} />
      <p className="text-sm text-muted-foreground">
        {w.name} · {ui("Срок сдачи", "Due", "截止日期")}{" "}
        {date(w.due_at, locale)} {ui("МСК", "MSK", "莫斯科时间")}
      </p>
      {!w.archive && (
        <p className="text-sm text-muted-foreground">
          {ui(
            "Прежний формат. Исходные данные могли измениться.",
            "Legacy assignment. Source data may have changed.",
            "旧版作业，原始数据可能已更改。",
          )}
        </p>
      )}
      {s.unavailable ? (
        <p role="status">
          {ui(
            "Данные работы временно недоступны. Долг не начисляется.",
            "Assignment data temporarily unavailable. No debt is counted.",
            "作业数据暂不可用，暂不计入欠交。",
          )}
        </p>
      ) : (
        !teacher &&
        w.archive && <EditionForm lang={locale} work={w.id} {...w.archive} />
      )}
      {teacher && result?.facts && (
        <details className="rounded-lg border p-4">
          <summary className="cursor-pointer font-medium">
            {locale === "ru"
              ? "Данные варианта"
              : locale === "zh"
                ? "版本数据"
                : "Variant records"}
          </summary>
          {sources && card ? (
            <ReviewSources result={result} card={card} />
          ) : (
            <AnswerKey spec={w.spec} result={result} />
          )}
          <ReviewFacts result={result} />
        </details>
      )}
      {w.spec.submissionMode !== "single_pdf" &&
        (w.spec.intro || (teacher && !w.spec.tables?.length)) && (
          <Button asChild variant="outline" size="sm">
            <a
              href={
                "/api/homework/export?locale=" +
                locale +
                "&work=" +
                w.id +
                (teacher ? "&assignment=" + s.assignment : "")
              }
              download
            >
              <Download />
              {w.spec.intro
                ? ui("Реестр варианта", "Variant register", "本版本名册")
                : ui("Данные задания", "Assignment data", "作业数据")}{" "}
              · CSV
            </a>
          </Button>
        )}
      {teacher && !!w.spec.tables?.length && (
        <div className="flex flex-wrap gap-2">
          {w.spec.tables?.map((t) => (
            <Button key={t} asChild variant="outline" size="sm">
              <a
                href={`/api/homework/export?locale=${locale}&work=${w.id}&table=${t}&assignment=${s.assignment}`}
                download
              >
                <Download />
                {courseLabel(tables[t], locale)} · CSV
              </a>
            </Button>
          ))}
        </div>
      )}
      {!teacher && info.active === s.assignment && (
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link target="_blank" href={"/" + locale + "/politics?tab=persons"}>
              <BookOpen />
              {ui("Мой Катариум", "My Catarium", "我的卡塔里乌姆")}
            </Link>
          </Button>
          {w.spec.tables?.filter(isSourceTable).map((t) => (
            <Button key={t} asChild size="sm">
              <a
                href={
                  "/api/homework/export?locale=" +
                  locale +
                  "&work=" +
                  w.id +
                  "&table=" +
                  t
                }
                download
              >
                <Download />
                {courseLabel(tables[t], locale)} · CSV
              </a>
            </Button>
          ))}
          {w.spec.source && !w.spec.tables && (
            <Button asChild size="sm">
              <a
                href={"/api/homework/export?locale=" + locale + "&work=" + w.id}
                download
              >
                <Download />
                {ui(
                  "Данные задания · CSV",
                  "Assignment data · CSV",
                  "作业数据 · CSV",
                )}
              </a>
            </Button>
          )}
          {w.spec.submissionMode !== "single_pdf" &&
            ((!w.spec.source && !w.spec.intro) ||
              (w.spec.controls &&
                !w.spec.tables?.includes("people") &&
                w.spec.source !==
                  ui("Политики", "Politicians", "政治人物"))) && (
              <Button asChild variant="outline" size="sm">
                <a href={"/api/homework/export?locale=" + locale} download>
                  <Download />
                  {w.spec.source
                    ? ui(
                        "Политики для контроля",
                        "Politicians for cross-checks",
                        "核对用政治人物",
                      )
                    : ui("Данные для Excel", "Data for Excel", "Excel 数据")}
                </a>
              </Button>
            )}
        </div>
      )}
      {editable &&
        (w.spec.submissionMode === "single_pdf" ? (
          <ReportUpload {...{ w, s, run, busy }} />
        ) : (
          <Editor {...{ w, s, run, busy }} />
        ))}
      {!editable && a?.submitted_at && <Solution w={w} a={a} result={result} />}
      {!editable && !a?.submitted_at && (
        <p className="text-muted-foreground">
          {teacher
            ? ui("Работа ещё не сдана.", "Not submitted yet.", "尚未提交。")
            : ui(
                "Для сдачи нужен активный вариант этого семестра.",
                "An active variant for this semester is required to submit.",
                "需使用本学期的有效版本才能提交。",
              )}
        </p>
      )}
      {teacher && result && a?.state === "submitted" && (
        <Review {...{ w, s, run, busy }} />
      )}
      {teacher &&
        result &&
        !sources &&
        w.spec.fields.length > 0 &&
        (w.spec.submissionMode === "single_pdf" || !a?.submitted_at) && (
          <details>
            <summary className="cursor-pointer font-medium">
              {ui(
                "Контрольные значения варианта",
                "Variant reference values",
                "版本参考值",
              )}
            </summary>
            <AnswerKey spec={w.spec} result={result} />
          </details>
        )}
      {s.history
        .slice(editable && a?.state === "returned" ? 0 : 1)
        .map((old) => (
          <details key={old.attempt} className="border-t pt-4">
            <summary className="cursor-pointer mb-3">
              {ui("Попытка", "Attempt", "提交次数")} {old.attempt} ·{" "}
              {locale === "ru"
                ? names[old.state]
                : statusText(old.state, locale)}
            </summary>
            <Solution w={w} a={old} result={result} historical />
          </details>
        ))}
    </section>
  );
}
async function load(): Promise<Info> {
  const r = await fetch(
    "/api/homework?locale=" + location.pathname.split("/")[1],
    { cache: "no-store" },
  );
  if (!r.ok) throw Error("Не удалось загрузить задания");
  return r.json();
}
export default function Homework() {
  const ui = useUiText();

  const { locale } = useDictionary();
  const [info, setInfo] = useState<Info>(),
    [error, fail] = useState(""),
    [notice, say] = useState(""),
    [busy, wait] = useState(false);
  const [view, update] = useState(defaults);
  const [returnGroup, back] = useState("");
  const [publishMode, setPublishMode] = useState<PublishMode>("bank");
  const [publishing, publish] = useState(false),
    [group, select] = useState(""),
    [work, open] = useState(""),
    [person, choose] = useState("");
  useEffect(() => {
    let live = true;
    load()
      .then((data) => {
        if (!live) return;
        setInfo(data);
        const params = new URLSearchParams(location.search);
        const g = params.get("group");
        const target = data.works.find((t) => t.id === params.get("work"));
        const student = target?.students.find(
          (s) => s.assignment === params.get("assignment"),
        );
        if (!data.teacher) {
          const semester = params.get("semester");
          if (
            semester &&
            (semester === "all" ||
              data.enrollments?.some((a) => a.id === semester))
          )
            update({ ...defaults, period: semester });
          if (target) open(target.id);
          return;
        }
        if (data.teacher && target && student) {
          open(target.id);
          choose(student.assignment);
          back(target.group_id);
          return;
        }
        if (g && data.groups.some((t) => t.id === g)) {
          select(g);
          publish(true);
          history.replaceState(null, "", location.pathname);
        }
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, []);
  const dashboard = info?.teacher === false && !work;
  useEffect(() => {
    if (!dashboard) return;
    let live = true,
      refreshing = false;
    async function refresh() {
      if (document.hidden || refreshing) return;
      refreshing = true;
      try {
        const data = await load();
        if (live && !data.teacher) {
          setInfo(data);
          fail("");
        }
      } catch {
        if (live)
          fail(
            ui(
              "Не удалось обновить кабинет. Показаны последние загруженные данные.",
              "Could not refresh. Showing the last available data.",
              "刷新失败。当前显示上次加载的数据。",
            ),
          );
      } finally {
        refreshing = false;
      }
    }
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      live = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [dashboard, ui]);
  const [unsent, keepUnsent] = useState("");
  const [needsRefresh, requireRefresh] = useState(false);
  async function run(data: object, message: string, files?: File[]) {
    fail("");
    say("");
    wait(true);
    try {
      if (needsRefresh) {
        setInfo(await load());
        requireRefresh(false);
        return;
      }
      keepUnsent("");
      const payload = JSON.stringify(data);
      const report = "requestId" in data && "answers" in data;
      const form = files?.length || report ? new FormData() : null;
      if (form) {
        form.append("payload", payload);
        files?.forEach((file) => form.append("file", file));
      }
      const r = await fetch("/api/homework?locale=" + locale, {
        method: "POST",
        headers: form
          ? { "X-Homework-Upload": "1" }
          : { "Content-Type": "application/json" },
        body: form ?? payload,
      });
      const outcome = await r.json().catch(() => null);
      if (!outcome)
        throw Error(
          locale === "zh"
            ? "上传中断，请重试。"
            : locale === "en"
              ? "Upload interrupted. Try again."
              : "Загрузка прервана. Повторите попытку.",
        );
      if (r.status === 409) {
        const draft = data as {
          comment?: string;
          method?: string;
          analysis?: string;
          answers?: string[];
        };
        keepUnsent(
          [
            draft.comment,
            draft.method,
            draft.analysis,
            ...(draft.answers ?? []),
          ]
            .filter(Boolean)
            .join("\n"),
        );
        requireRefresh(true);
        setInfo(await load());
        requireRefresh(false);
        fail(
          locale === "zh"
            ? "作业状态已更新，请核对后再操作。"
            : locale === "en"
              ? "Assignment refreshed. Check its current status before continuing."
              : "Работа изменилась. Данные обновлены, проверьте текущее состояние.",
        );
        return;
      }
      if (!r.ok) throw Error(outcome.error);
      const next = await load();
      setInfo(next);
      say(message);
      if (outcome.id) {
        publish(false);
        open(outcome.id);
      }
    } catch (e) {
      fail(
        e instanceof TypeError && "requestId" in data
          ? locale === "zh"
            ? "上传中断，请重试。"
            : locale === "en"
              ? "Upload interrupted. Try again."
              : "Загрузка прервана. Повторите попытку."
          : e instanceof Error
            ? e.message
            : {
                ru: "Сбой соединения",
                en: "Connection failed",
                zh: "连接失败",
              }[locale],
      );
    } finally {
      wait(false);
    }
  }
  const [search, searchFor] = useState(""),
    [filter, setFilter] = useState("");
  const w = info?.works.find((t) => t.id === work);
  const s = info?.teacher
    ? w?.students.find((st) => st.assignment === person)
    : w?.students[0];
  function go(id = "", assignment = "") {
    fail("");
    say("");
    publish(false);
    keepUnsent("");
    setPublishMode("bank");
    if (work !== id) {
      searchFor("");
      setFilter("");
    }
    if (info?.teacher && location.hash.startsWith("#source-")) {
      window.history.replaceState(window.history.state, "", location.pathname);
    }
    if (info?.teacher === false) {
      const params = new URLSearchParams();
      if (view.period) params.set("semester", view.period);
      if (id) params.set("work", id);
      window.history.replaceState(
        window.history.state,
        "",
        location.pathname + (params.size ? "?" + params : ""),
      );
    }
    open(id);
    choose(assignment);
  }
  const visible =
    w?.students.filter(
      (st) =>
        (!filter ||
          (st.history[0] ? workState(st.history[0]) : "empty") === filter) &&
        (st.login.toLowerCase().includes(search.trim().toLowerCase()) ||
          String(st.variant) === search.trim()),
    ) ?? [];
  if (!info)
    return (
      <p>
        {courseLabel(error, locale) ||
          ui("Загрузка заданий…", "Loading assignments…", "正在加载作业…")}
      </p>
    );
  const teacher = info.teacher;
  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {teacher && (
            <p className="text-sm text-muted-foreground">
              {ui("Преподаватель", "Instructor", "教师")}
            </p>
          )}
          <h1 className="text-3xl font-bold">
            {teacher
              ? publishing
                ? publishMode === "new"
                  ? ui("Создать задание", "Create assignment", "创建作业")
                  : publishMode === "copy"
                    ? ui("Редактировать задание", "Edit assignment", "编辑作业")
                    : ui("Выдать задание", "Assign work", "布置作业")
                : ui("Журнал заданий", "Assignment log", "作业记录")
              : work
                ? ui("Мои задания", "My assignments", "我的作业")
                : ui("Личный кабинет", "My dashboard", "个人中心")}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {teacher && !work && !publishing && (
            <Button asChild variant="outline">
              <Link href={"/" + locale + "/homework/plan"}>
                {ui("Учебный план", "Course plan", "教学计划")}
              </Link>
            </Button>
          )}
          {teacher && !work && !publishing && (
            <Button asChild variant="outline">
              <Link href={"/" + locale + "/homework/grades"}>
                <Table2 />
                {ui("Успеваемость", "Gradebook", "成绩册")}
              </Link>
            </Button>
          )}
          {returnGroup ? (
            <Button asChild variant="outline">
              <Link
                href={"/" + locale + "/homework/grades?group=" + returnGroup}
              >
                <ArrowLeft />
                {ui("К успеваемости", "Back to gradebook", "返回成绩册")}
              </Link>
            </Button>
          ) : work || publishing ? (
            <Button
              disabled={busy}
              variant="outline"
              onClick={() => go(teacher && person ? work : "")}
            >
              <ArrowLeft />
              {!teacher
                ? ui("В кабинет", "My dashboard", "个人中心")
                : person
                  ? ui("К группе", "Back to group", "返回小组")
                  : ui("К списку", "Back to list", "返回列表")}
            </Button>
          ) : (
            <>
              {teacher && (
                <Button variant="outline" onClick={() => location.reload()}>
                  <RefreshCw />
                  {ui("Обновить", "Refresh", "刷新")}
                </Button>
              )}
              {teacher && info.groups.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => {
                    go();
                    setPublishMode("new");
                    publish(true);
                  }}
                >
                  <Plus />
                  {ui("Конструктор", "Assignment builder", "作业编辑器")}
                </Button>
              )}
              {teacher && info.groups.length > 0 && (
                <Button
                  onClick={() => {
                    go();
                    publish(true);
                  }}
                >
                  <Plus />
                  {ui("Выдать задание", "Assign work", "布置作业")}
                </Button>
              )}
            </>
          )}
        </div>
      </header>
      {error && (
        <div
          role="alert"
          className="sticky top-2 z-10 rounded-xl border border-destructive bg-card p-3 text-destructive"
        >
          {courseLabel(error, locale)}
          {unsent && (
            <textarea
              className={control}
              readOnly
              aria-label={
                locale === "zh"
                  ? "未发送的文本"
                  : locale === "en"
                    ? "Unsent text"
                    : "Неотправленный текст"
              }
              value={unsent}
            />
          )}
        </div>
      )}
      {notice && (
        <p
          role="status"
          className="sticky top-2 z-10 rounded-xl bg-foreground text-background p-3"
        >
          {notice}
        </p>
      )}
      {publishing ? (
        <Publish
          mode={publishMode}
          modeSet={setPublishMode}
          reload={setInfo}
          {...{ info, group, busy }}
        />
      ) : w && s ? (
        <Detail
          key={
            locale +
            w.id +
            s.assignment +
            "-" +
            (s.history[0]?.attempt ?? 0) +
            "-" +
            (s.history[0]?.revision ?? 0)
          }
          {...{ info, w, s, run, busy }}
        />
      ) : w ? (
        <section className={panel}>
          <Instructions
            origin={w.archive?.origin}
            spec={w.spec}
            note={w.note}
          />
          <p className="text-sm text-muted-foreground">
            {w.name} · {w.term} {ui("· Срок сдачи", "· Due", "· 截止")}{" "}
            {date(w.due_at, locale)} {ui("МСК", "MSK", "莫斯科时间")}
          </p>
          <h3 className="text-xl font-semibold">
            {ui("Группа ·", "Group ·", "小组 ·")} {visible.length}{" "}
            {ui("из", "of", "/")} {w.students.length}
          </h3>
          {!w.students.length && (
            <p>
              {ui(
                "В группе пока нет студентов. Задание появится у них при зачислении.",
                "This group has no students yet. They will see this assignment when they join.",
                "该小组暂无学生。加入后即可看到此作业。",
              )}
            </p>
          )}
          {w.students.length > 0 && (
            <div className="flex gap-3">
              <Input
                type="search"
                aria-label={ui("Поиск студента", "Find a student", "查找学生")}
                placeholder={ui(
                  "Логин или номер варианта",
                  "Username or variant number",
                  "用户名或版本号",
                )}
                value={search}
                onChange={(e) => searchFor(e.target.value)}
              />
              <select
                className="bg-background rounded-md border px-3 text-sm"
                aria-label={ui(
                  "Статус работы",
                  "Submission status",
                  "作业状态",
                )}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">
                  {ui("Все статусы", "All statuses", "全部状态")}
                </option>
                <option value="empty">
                  {ui("Не сдано", "Not submitted", "未提交")}
                </option>
                {Object.entries(names).map(([k, v]) => (
                  <option key={k} value={k}>
                    {locale === "ru"
                      ? v
                      : statusText(k as keyof typeof names, locale)}
                  </option>
                ))}
              </select>
            </div>
          )}
          {!!w.students.length && !visible.length && (
            <p>
              {ui(
                "Нет работ по выбранным условиям",
                "No matching submissions",
                "无匹配的作业",
              )}
            </p>
          )}
          {visible.map((st) => (
            <button
              key={st.assignment}
              onClick={() => go(w.id, st.assignment)}
              className="grid w-full items-center grid-cols-[1fr_1fr_1fr_auto] text-left gap-3 rounded-xl border p-4 hover:bg-muted"
            >
              <strong className="break-all">{st.login}</strong>
              <span className="text-sm">
                {ui("Вариант №", "Variant", "版本")} {st.variant}
              </span>
              <Status s={st} w={w} />
              <span className="text-sm">
                {st.history[0]?.state === "submitted"
                  ? ui("Проверить →", "Review →", "批改 →")
                  : ui("Открыть →", "Open →", "打开 →")}
              </span>
            </button>
          ))}
        </section>
      ) : !teacher ? (
        <StudentDashboard
          works={info.works}
          active={info.active}
          login={info.login ?? ""}
          enrollments={info.enrollments ?? []}
          view={view}
          update={(next) => {
            if (next.period !== view.period)
              window.history.replaceState(
                window.history.state,
                "",
                location.pathname +
                  (next.period
                    ? "?semester=" + encodeURIComponent(next.period)
                    : ""),
              );
            update(next);
          }}
          open={go}
        />
      ) : (
        <div className="space-y-3">
          {!info.works.length && (
            <div className={panel}>
              <h2 className="text-xl font-semibold">
                {ui(
                  "Пока нет выданных заданий",
                  "No assignments yet",
                  "尚未布置作业",
                )}
              </h2>
              <p className="text-muted-foreground">
                {info.groups.length
                  ? ui(
                      "Выберите шаблон в банке заданий и назначьте срок сдачи.",
                      "Choose a template from the assignment bank and set a due date.",
                      "请从题库选择模板并设置截止日期。",
                    )
                  : ui(
                      "Создайте учебную группу, чтобы выдать первую работу.",
                      "Create a group to assign the first exercise.",
                      "请先创建小组再布置第一份作业。",
                    )}
              </p>
              <Button variant="outline" asChild>
                <Link href={"/" + locale + "/study"}>
                  {ui("Учебные группы", "Study groups", "教学小组")}
                </Link>
              </Button>
            </div>
          )}
          {info.works.map((item) => (
            <button
              key={item.id}
              onClick={() => go(item.id)}
              className="w-full text-left rounded-2xl border bg-card p-5 flex gap-5 items-center justify-between hover:bg-muted/60"
            >
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">
                  {item.name} · {item.term}
                </p>
                <h2 className="font-semibold text-lg">
                  {item.spec.title}
                  {item.optional
                    ? ui(" · Дополнительное", " · Optional", " · 选交")
                    : ""}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {ui("До", "Due", "截止")} {date(item.due_at, locale)}{" "}
                  {ui("МСК", "MSK", "莫斯科时间")}
                </p>
              </div>
              <div className="text-sm text-right">
                <strong>
                  {
                    item.students.filter(
                      (st) => st.history[0]?.state === "submitted",
                    ).length
                  }{" "}
                  {ui("на проверке", "awaiting review", "待批改")}
                </strong>
                <p className="text-muted-foreground">
                  {
                    item.students.filter(
                      (st) => st.history[0]?.state === "graded",
                    ).length
                  }{" "}
                  {ui("из", "of", "/")} {item.students.length}{" "}
                  {ui("проверено", "reviewed", "已批改")}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
