export const states = {
  locked: "Не открыто",
  missing: "Не сдано",
  draft: "Черновик",
  returned: "На доработке",
  submitted: "На проверке",
  graded: "Оценено",
};
type State = keyof typeof states;
export type Attempt = {
  state: State;
  grade: number | null;
  attempt: number;
  submitted: string | null;
  late?: boolean;
  reviewed: string | null;
  comment: string | null;
};
export type Roster = {
  id: string;
  name: string;
  term: string;
  works: {
    optional?: boolean;
    id: string;
    title: string;
    due: string;
    overdue: boolean;
  }[];
  students: {
    id: string;
    login: string;
    variant: number;
    locked?: string[];
    paused?: string[];
    latest: Record<string, Attempt>;
  }[];
};
export function summarize(
  items: { grade: number | null; debt: boolean; state: State }[],
) {
  let sum = 0,
    graded = 0,
    debts = 0,
    pending = 0;
  for (const item of items) {
    if (item.grade !== null) {
      sum += item.grade;
      graded++;
    }
    if (item.debt) debts++;
    if (item.state === "submitted") pending++;
  }
  return {
    average: graded ? Math.round((sum * 100) / graded) / 100 : null,
    graded,
    debts,
    pending,
  };
}
// A new attempt can only follow a return. Saving corrections is not a submission.
export function workState<T extends State>(a: {
  state: T;
  attempt: number;
}): T | "returned" {
  return a.state === "draft" && a.attempt > 1 ? "returned" : a.state;
}

export function gradeStatus(
  overdue: boolean,
  attempt?: Pick<Attempt, "state" | "grade" | "attempt">,
) {
  const state = attempt ? workState(attempt) : "missing";
  return {
    state,
    grade: attempt?.state === "graded" ? attempt.grade : null,
    debt:
      overdue &&
      (state === "missing" || state === "draft" || state === "returned"),
  };
}
export function report(group: Roster) {
  const students = group.students.map(
    ({ id, login, variant, latest, locked, paused }) => {
      const cells = group.works.map((w) => {
        const a: Attempt | undefined = latest[w.id];
        return {
          ...(locked?.includes(w.id)
            ? { state: "locked" as const, grade: null, debt: false }
            : gradeStatus(
                w.overdue && !w.optional && !paused?.includes(w.id),
                a,
              )),
          attempt: a?.attempt ?? null,
          submitted: a?.submitted ?? null,
          reviewed: a?.reviewed ?? null,
          comment: a?.comment ?? null,
          late:
            a?.late ??
            (!!a?.submitted && Date.parse(a.submitted) > Date.parse(w.due)),
        };
      });
      return { id, login, variant, cells, ...summarize(cells) };
    },
  );
  const works = group.works.map((w, i) => ({
    ...w,
    ...summarize(students.map((s) => s.cells[i])),
  }));
  return {
    ...group,
    works,
    students,
    ...summarize(students.flatMap((s) => s.cells)),
  };
}
export type GroupReport = ReturnType<typeof report>;
export type Cell = GroupReport["students"][number]["cells"][number];
export function statusText(state: keyof typeof states, lang: string) {
  if (lang === "en")
    return {
      locked: "Locked",
      missing: "Not submitted",
      draft: "Draft",
      returned: "Revision requested",
      submitted: "Under review",
      graded: "Graded",
    }[state];
  if (lang === "zh")
    return {
      locked: "未开放",
      missing: "未提交",
      draft: "草稿",
      returned: "需修改",
      submitted: "待批阅",
      graded: "已评分",
    }[state];
  return states[state];
}
export function display(c: Cell, locale = "ru") {
  if (c.grade !== null) return c.grade;
  const prefix =
    locale === "en"
      ? "Overdue · "
      : locale === "zh"
        ? "逾期未交 · "
        : "Долг · ";
  return (c.debt ? prefix : "") + statusText(c.state, locale);
}
export const termLabel = (term: string, locale = "ru") =>
  locale === "en"
    ? term.slice(0, 4) + " · Semester " + term.slice(-1)
    : locale === "zh"
      ? term.slice(0, 4) + " 年 · 第 " + term.slice(-1) + " 学期"
      : term.slice(0, 4) + " · " + term.slice(-1) + " полугодие";
export const rules =
  "Средний балл учитывает все выставленные оценки, включая 0. Долг — несданная работа, черновик или работа на доработке после срока. Дополнительные, закрытые и сданные на проверку работы долгом не считаются.";
export const gradeRules = (locale: string) =>
  locale === "zh"
    ? "平均分包括所有已登记成绩，含零分。到期未交、草稿或待修改的作业均计为逾期。选交、未开放及已交待批的作业不计入逾期。"
    : locale === "en"
      ? "The average includes every recorded grade, including zero. Unsubmitted work, drafts and revisions count as overdue after the deadline. Optional, locked and submitted work is excluded from the overdue count."
      : rules;
const dateFormat = (lang: string) =>
  new Intl.DateTimeFormat(lang, {
    timeZone: "Europe/Moscow",
    dateStyle: "short",
    timeStyle: "short",
  });
const dates = {
  ru: dateFormat("ru-RU"),
  en: dateFormat("en-GB"),
  zh: dateFormat("zh-CN"),
};
export const dateMSK = (s: string, lang = "ru") =>
  dates[lang === "en" || lang === "zh" ? lang : "ru"].format(new Date(s));
