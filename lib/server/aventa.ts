import { extras } from "./catalog-runtime";
import { baseCourse } from "./course-data";
import { readingCourse } from "./release-data";
import { bounded } from "./variant-limits.mjs";
import { rows } from "./api";
import { courseDate } from "../course-calendar";
import type { Locale } from "@/app/[lang]/dictionaries";

export const aventaId = "7a5fc245-443f-40f1-8665-d35f550c10d0";
export const cashLimit = baseCourse.Facts.quote.limit;

// Three coprime cycles. The quote belongs to the voyage, not to either rig.
// V1 changes only quoted prices. The allowances are fixed by the shift sheet.
export function quoteV1(variant: number, q = baseCourse.Facts.quote) {
  const change = (period: number, step: number, offset: number) =>
    variant
      ? 100 * (((variant * step + offset) % period) - Math.floor(period / 2))
      : 0;
  const vessel = bounded(q.vessel, q.vessel + change(17, 10, 14));
  const work = [
    {
      rig: "P-07",
      hours: q.hours[0],
      fee: bounded(q.fee[0], q.fee[0] + change(13, 5, 11)),
    },
    {
      rig: "P-08",
      hours: q.hours[1],
      fee: bounded(q.fee[1], q.fee[1] + change(11, 6, 3)),
    },
  ].map((item) => ({ ...item, allowance: item.hours * q.premium }));
  const services = work.reduce((sum, p) => sum + p.fee + p.allowance, 0);
  const requested = Math.max(0, services + 2 * vessel - q.limit);
  return { work, vessel, services, requested };
}

export async function account(day: number) {
  const [record] = await rows(
    "select employee_count,average_salary,net_profit,balance from campus.companies_at($1) where id=$2",
    [day, aventaId],
  );
  return record;
}

export type Paper = {
  number: string;
  title: string;
  day: number;
  entries: [string, string | number][];
  note?: string;
};
export async function papers(
  lang: Locale,
  start: string,
  day: number,
  variant: number,
  group?: string,
) {
  const course = await readingCourse(group, day);
  const docs = course.Documents;
  const list: Paper[] = [];
  function append(number: keyof typeof docs, values: (string | number)[]) {
    const d = docs[number],
      copy = d[lang];
    if (copy.labels.length !== values.length)
      throw Error("Document fields do not match");
    list.push({
      day: d.day,
      number,
      title: copy.title
        .replace("{start}", courseDate(start, -3))
        .replace("{end}", courseDate(start, 0)),
      entries: copy.labels.map((label, i) => [label, values[i]]),
      note: "note" in copy ? copy.note : undefined,
    });
  }
  for (const id of ["F-01", "F-04"] as const) {
    if (docs[id].day > day) break;
    const a = await account(docs[id].day);
    append(id, [a.employee_count, a.average_salary, a.net_profit, a.balance]);
  }
  function combined() {
    for (const r of extras(course.editorial, "Documents")) {
      if (+r.day <= day)
        list.push({ day: +r.day, number: r.id, title: r[lang], entries: [] });
    }
    const byId = new Map(list.map((doc) => [doc.number, doc]));
    for (const section of ["DocumentValues", "Rates"]) {
      for (const r of extras(course.editorial, section)) {
        const doc = byId.get(r.document);
        if (doc)
          doc.entries.push([
            r[lang],
            section === "Rates" ? +r.amount : r.value,
          ]);
      }
    }
    return list.sort((a, b) => a.day - b.day);
  }
  if (day < 5) return combined();
  const { work, vessel, requested } = quoteV1(variant, course.Facts.quote);
  for (const [i, w] of work.entries())
    append(i === 0 ? "E-07" : "E-08", [w.fee, w.hours, w.allowance, vessel]);
  const [budget] = await rows(
    "select funding,quantity from campus.production where company_id=$1 and day=1 order by (id='3c1adf15-9106-9490-84fa-28e9fe8c6539') desc,id limit 1",
    [aventaId],
  );
  const limit = course.Facts.quote.limit;
  append("B-05", [
    Number(budget.quantity),
    Number(budget.funding),
    Number(budget.funding) - limit,
    limit,
    0,
  ]);
  append("H-01", docs["H-01"].values);
  append("G-05", [2, requested, 0]);
  if (day >= 6) append("S-17", [vessel, String(docs["S-17"].values[1])]);
  return combined();
}
