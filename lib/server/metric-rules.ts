import {
  activeOps,
  arithmetic,
  tables,
  type Mixed,
  type Table,
  type Column,
} from "../homework-builder";
import { condition } from "./builder";
import { values, type Row } from "./builder-data";
import {
  add,
  decimal,
  difference,
  divide,
  leaders,
  rounded,
  serial,
  total,
  type Fraction,
} from "./measure";

export class RuleError extends Error {
  constructor(
    public path: string,
    message: string,
  ) {
    super(message);
  }
}
type Result = {
  raw: Fraction | null;
  text?: string;
  reason?: string;
  numerator?: number;
  denominator?: number;
};
const missing = (reason: string): Result => ({ raw: null, reason });
const number = (value: number): Result => ({ raw: decimal(value) });
const money =
  /зарплат|прибыл|баланс|капитал|расходы|предложение по закону|финансирован|KAT/i;
export function validateScope(d: Mixed, period?: string) {
  for (const [i, m] of d.metrics.entries()) {
    const path = "definition.metrics." + i + ".";
    if (!Object.hasOwn(activeOps, m.op))
      throw new RuleError(path + "op", "Операция недоступна");
    if (m.currency !== undefined && m.currency !== "KAT")
      throw new RuleError(path + "currency", "Проверьте валюту показателя");
    if (
      m.period !== undefined &&
      (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m.period) ||
        (period && m.period !== period))
    )
      throw new RuleError(
        path + "period",
        "Период показателя не совпадает с датой среза",
      );
  }
  for (const [i, f] of d.formulas.entries()) {
    const path = "definition.formulas." + i + ".";
    if (f.op !== "sum" && f.op !== "difference")
      throw new RuleError(path + "op", "Операция недоступна");
    const l = d.metrics[f.left],
      r = d.metrics[f.right];
    if (!l || !r || f.left === f.right)
      throw new RuleError(path + "right", "Проверьте номера показателей");
    if (l.period && r.period && l.period !== r.period)
      throw new RuleError(
        "definition.metrics." + f.right + ".period",
        "Периоды не совпадают",
      );
  }
}
export function compileRules(d: Mixed, meta: Map<Table, Column[]>) {
  validateScope(d);
  const rules = d.metrics.map((m, i) => {
    const path = "definition.metrics." + i + ".",
      cols = meta.get(m.source) ?? [];
    const { op, field } = m;
    if (!cols.length)
      throw new RuleError(path + "source", "В источнике нет данных");
    const column = cols.find((c) => c.name === field);
    if (op === "count" || op === "share") {
      if (field)
        throw new RuleError(
          path + "field",
          "Для подсчёта строк поле не требуется",
        );
    } else if (
      !column ||
      (!column.numeric && op !== "countDistinct" && op !== "leaders")
    )
      throw new RuleError(path + "field", "Выберите доступное поле показателя");
    if (m.currency && !money.test(field))
      throw new RuleError(path + "currency", "Проверьте валюту показателя");
    const filters = (kind: "base" | "target") =>
      m[kind].map((f, j) => {
        const where = path + kind + "." + j;
        if (!cols.some((c) => c.name === f.field))
          throw new RuleError(where + ".field", "Поле фильтра недоступно");
        try {
          return condition(f, cols);
        } catch {
          throw new RuleError(where + ".value", "Проверьте условие фильтра");
        }
      });
    const base = filters("base"),
      target = filters("target");
    if ((op === "share" || op === "rank") !== Boolean(target.length))
      throw new RuleError(path + "target", "Проверьте выборку показателя");
    const summary = (conditions: typeof base) =>
      conditions.map((f) => f.label).join(" и ");
    const label = [
      tables[m.source],
      activeOps[op as keyof typeof activeOps],
      field,
      summary(base),
      summary(target),
    ]
      .filter(Boolean)
      .join(" · ");
    const unit =
      op === "share"
        ? "%"
        : op === "count" || op === "countDistinct"
          ? "count"
          : op === "rank"
            ? "rank"
            : op === "leaders"
              ? "leaders"
              : money.test(field)
                ? "KAT"
                : field;
    function evaluate(input: Row[]): Result {
      const group = input.filter((r) => base.every((f) => f.test(r)));
      const match = (r: Row) => target.every((f) => f.test(r));
      if (op === "count") return number(group.length);
      if (op === "share") {
        const n = group.filter(match).length;
        return group.length
          ? {
              raw: divide(decimal(n), decimal(group.length)),
              numerator: n,
              denominator: group.length,
            }
          : { ...missing("нулевой знаменатель"), numerator: 0, denominator: 0 };
      }
      const list = group.flatMap((r) => values(r, field));
      if (op === "countDistinct") return number(new Set(list).size);
      if (op === "leaders") {
        const counts = new Map<string, Fraction>();
        for (const r of group)
          for (const v of new Set(values(r, field).map(String)))
            counts.set(v, add(counts.get(v) ?? decimal(0), decimal(1)));
        const ids = leaders(counts);
        return ids.length
          ? { raw: null, text: ids.join(", ") }
          : missing("нет значений для определения лидера");
      }
      const nums = list
        .filter((v): v is number => typeof v === "number")
        .map(decimal);
      if (!nums.length) return missing("нет числовых значений");
      if (op === "rank") {
        const chosen = group.filter(match);
        const v = chosen[0]?.[field];
        if (chosen.length !== 1 || typeof v !== "number")
          return missing("нужна одна запись с числовым значением");
        const score = decimal(v);
        return number(
          1 + nums.filter((x) => difference(x, score).n > BigInt(0)).length,
        );
      }
      const sum = total(nums);
      return { raw: op === "avg" ? divide(sum, decimal(nums.length)) : sum };
    }
    return { label, unit, evaluate };
  });
  const formulae = d.formulas.map((f, i) => {
    const unit = rules[f.left].unit;
    if (unit !== rules[f.right].unit || unit === "leaders")
      throw new RuleError(
        "definition.formulas." + i + ".right",
        "Единицы измерения не совпадают",
      );
    return {
      unit: f.op === "difference" && unit === "%" ? "pp" : unit,
      label:
        arithmetic[f.op] +
        " · № " +
        (f.left + 1) +
        (f.op === "sum" ? " + " : " − ") +
        "№ " +
        (f.right + 1) +
        (unit === "%" && f.op === "difference" ? ", п. п." : ""),
    };
  });
  const fields = [...rules, ...formulae].map(({ label, unit }) => ({
    label,
    digits: ["count", "rank", "leaders"].includes(unit) ? 0 : 2,
  }));
  if (new Set(fields.map((f) => f.label)).size !== fields.length)
    throw new RuleError("definition.metrics", "Показатели повторяются");
  function measure(get: (source: Table) => Row[]) {
    const results = rules.map((r, i) => r.evaluate(get(d.metrics[i].source)));
    for (const f of d.formulas) {
      const a = results[f.left],
        b = results[f.right];
      results.push(
        a.raw && b.raw
          ? {
              raw:
                f.op === "sum" ? add(a.raw, b.raw) : difference(a.raw, b.raw),
            }
          : missing(a.reason ?? b.reason ?? "неприменимая операция"),
      );
    }
    return results.map(({ raw, reason, text, numerator, denominator }, i) => {
      const unit = (rules[i] ?? formulae[i - rules.length]).unit;
      return {
        label: fields[i].label,
        unit,
        numerator: numerator ?? (raw ? serial(raw.n) : null),
        denominator: denominator ?? (raw ? serial(raw.d) : null),
        value: raw
          ? rounded(raw, unit === "%" || unit === "pp")
          : (text ?? "н/д"),
        reason,
      };
    });
  }
  return { fields, measure };
}
