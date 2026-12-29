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
export function display(c: Cell) {
  if (c.grade !== null) return c.grade;
  return (c.debt ? "Долг · " : "") + states[c.state];
}
export const termLabel = (term: string) =>
  term.slice(0, 4) + " · " + term.slice(-1) + " полугодие";
export const rules =
  "Средний балл учитывает все выставленные оценки, включая 0. Долг — несданная работа, черновик или работа на доработке после срока. Дополнительные, закрытые и сданные на проверку работы долгом не считаются.";
const dates = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  dateStyle: "short",
  timeStyle: "short",
});
export const dateMSK = (s: string) => dates.format(new Date(s));
