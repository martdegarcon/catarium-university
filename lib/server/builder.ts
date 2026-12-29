import {
  comparisons,
  ops,
  numericOps,
  sources,
  type Definition,
  type Filter,
  type Column,
} from "../homework-builder";
import { values, type Row } from "./builder-data";
import type { Person } from "./politics-snapshot";
import { StudyError } from "./study";

function invalid(message: string): never {
  throw new StudyError(400, message);
}
const missing = "н/д";
export function condition(f: Filter, cols: Column[]) {
  const c = cols.find((x) => x.name === f.field);
  if (!c) invalid("Выберите доступное поле");
  const op = f.op,
    empty = op === "empty" || op === "filled";
  const value = f.value.replace(",", ".");
  if (
    !empty &&
    (!f.value || (c.numeric && !/^-?\d{1,13}(\.\d{1,2})?$/.test(value)))
  )
    invalid("Проверьте значение фильтра «" + f.field + "»");
  if (
    (!c.numeric && ["lt", "lte", "gt", "gte"].includes(op)) ||
    (c.numeric && op === "contains")
  )
    invalid("Проверьте сравнение для поля «" + f.field + "»");
  const needle = c.numeric ? Number(value) : f.value;
  const label = [
    f.field,
    comparisons[op],
    empty ? "" : c.numeric ? String(needle) : "«" + f.value + "»",
  ]
    .join(" ")
    .trim();
  return {
    label,
    test: (row: Row) => {
      const vs = values(row, f.field);
      if (empty) return op === "empty" ? !vs.length : !!vs.length;
      if (!vs.length) return false;
      if (op === "ne") return !vs.includes(needle);
      return vs.some((v) => {
        switch (op) {
          case "contains":
            return String(v).toLowerCase().includes(f.value.toLowerCase());
          case "gt":
            return v > needle;
          case "gte":
            return v >= needle;
          case "lt":
            return v < needle;
          case "lte":
            return v <= needle;
          default:
            return v === needle;
        }
      });
    },
  };
}

export function compile(d: Definition, cols: Column[]) {
  const metrics = d.metrics.map((m, i) => {
    const { op, field } = m;
    const numeric = numericOps.includes(op);
    if (
      (numeric || op === "distinct") &&
      !cols.some((c) => c.name === field && (!numeric || c.numeric))
    )
      invalid("Выберите поле для показателя № " + (i + 1));
    if (op === "share" && !m.target.length)
      invalid("Уточните числитель доли № " + (i + 1));
    const base = m.base.map((f) => condition(f, cols)),
      target = m.target.map((f) => condition(f, cols));
    const describe = (list: typeof base) =>
      list.map((f) => f.label).join(" и ");
    const label =
      ops[op] +
      (op === "share"
        ? " (" + describe(target) + ")"
        : op === "count"
          ? ""
          : " · " + field) +
      (base.length
        ? " среди записей, где " + describe(base)
        : " по всей выборке");
    return {
      label,
      digits: numeric || op === "share" ? 2 : 0,
      calc: (rows: Row[]) => {
        const group = rows.filter((r) => base.every((f) => f.test(r)));
        if (op === "count") return group.length;
        if (op === "share")
          return group.length
            ? Math.round(
                (10000 *
                  group.filter((r) => target.every((f) => f.test(r))).length) /
                  group.length,
              ) / 100
            : missing;
        const all = group.flatMap((r) => values(r, field));
        if (op === "distinct") return new Set(all).size;
        const nums = all
          .filter((x): x is number => typeof x === "number")
          .map((x) => Math.round(x * 100));
        if (!nums.length) return missing;
        const total = nums.reduce((n, v) => n + v, 0);
        switch (op) {
          case "min":
            return Math.min(...nums) / 100;
          case "max":
            return Math.max(...nums) / 100;
          case "sum":
            return total / 100;
          case "mean":
            return (
              (Math.sign(total) * Math.round(Math.abs(total) / nums.length)) /
              100
            );
          case "median": {
            nums.sort((a, b) => a - b);
            const pair =
              nums[Math.floor((nums.length - 1) / 2)] +
              nums[Math.floor(nums.length / 2)];
            return (Math.sign(pair) * Math.round(Math.abs(pair) / 2)) / 100;
          }
        }
        return invalid("Операция недоступна в прежней версии");
      },
    };
  });
  if (new Set(metrics.map((m) => m.label)).size !== metrics.length)
    invalid("Показатели повторяются. Измените условие или удалите копию.");
  const fields = metrics.map(({ label, digits }) => ({ label, digits }));
  if (d.controls) fields.push(...controlFields);
  const spec = {
    title: d.title,
    prompt: d.prompt,
    fields,
    source: sources[d.source],
    controls: d.controls,
  };
  // The same immutable dataset may be shared by every student in one preview.
  const cache = new WeakMap<Row[], (string | number)[]>();
  return {
    spec,
    compute(rows: Row[], people: Person[]) {
      const values = cache.get(rows) ?? metrics.map((m) => m.calc(rows));
      cache.set(rows, values);
      const answers = [...values];
      if (d.controls) answers.push(...controlAnswers(people));
      return answers;
    },
  };
}

export const controlFields = [
  "Состоят в браке",
  "Имеют детей",
  "Всего детей",
].map((label) => ({ label: "Личный Катариум · " + label, digits: 0 }));
export function controlAnswers(people: Person[]) {
  return [
    people.filter((p) => p.is_married).length,
    people.filter((p) => Number(p.children) > 0).length,
    people.reduce((n, p) => n + (p.children ?? 0), 0),
  ];
}
