import { publicationTime } from "./course-calendar";

export type NewsRow = {
  title: string;
  body: string;
  author: string;
  category: string;
};
export type NewsPlan = {
  rows: NewsRow[];
  excluded: string[];
  percent: number;
  mode: "gradual" | "all";
  perDay: number;
  start: number;
  source: "mixed" | "own";
};
export type PublishedNews = NewsPlan & { revision: number; origin: string };
export const firstImportId = 500000000;
export const maxArticles = 1800;
export const numberLimit = 30;
export type NumberHit = {
  key: string;
  start: number;
  raw: string;
  amount: number;
  decimals: number;
  money: boolean;
  percent: boolean;
};
export const line = (row: NewsRow) => row.title + "\n" + row.body;

// Keep dates, contact details, ranges and references outside the set of possible edits.
// Work in fixed point so an integer headcount cannot move by more than the chosen limit.
export function suggestions(row: NewsRow, index: number) {
  const text = line(row),
    hits: NumberHit[] = [];
  const protectedText = text.replace(
    /(?:https?:\/\/|www\.)\S+|(?:\+?\d{1,3}[ \u00a0.-]*)?\(?\d{3}\)?[ \u00a0.-]*\d{3}[ \u00a0.-]*\d{2}[ \u00a0.-]*\d{2}\b|\b\d{1,4}[./-]\d{1,2}[./-]\d{1,4}\b/g,
    (match) => " ".repeat(match.length),
  );
  for (const m of protectedText.matchAll(
    /\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[,.]\d+)?|\d+(?:[,.]\d+)?/g,
  )) {
    const raw = m[0],
      start = m.index!,
      before = text.slice(Math.max(0, start - 64), start),
      after = text.slice(start + raw.length, start + raw.length + 55);
    if (/^0\d/.test(raw) || raw !== text.slice(start, start + raw.length))
      continue;
    if (
      /[\p{L}\d_\/+#@№-]$|\d[.:,]$|(?:№|#|\+|(?<!\p{L})(?:код|номер|номера|фз|статья|статьи|ст\.|закон|пункт|глава|id|тел\.?|phone|no\.))\s*$|\d\s*[–—-]\s*$/iu.test(
        before,
      ) ||
      /^[\p{L}\d_\/-]|^[.:,]\d|^\s*[-–—]\s*\d|^\s*(?:январ|феврал|марта|апрел|мая|июн|июл|август|сентябр|октябр|ноябр|декабр|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|г\.|год(?:а|у|ом|е)?(?!\p{L})|фз)/iu.test(
        after,
      )
    )
      continue;
    const [n, fraction = ""] = raw.replace(/\s/g, "").split(/[,.]/);
    const value = Number(n + "." + fraction);
    if (
      value <= 0 ||
      n.length > 9 ||
      fraction.length > 4 ||
      (!fraction &&
        !/\s/.test(raw) &&
        value >= 1900 &&
        value <= 2100 &&
        !/^\s*(?:руб|₽|KAT|КАТ|человек|мест|сотрудник|млн)/iu.test(after))
    )
      continue;
    const money =
      /^\s*(?:млн|млрд|тыс\.|million|billion|тысяч|KAT|КАТ|руб|₽|€|\$)/iu.test(
        after,
      ) || /[$€₽]\s*$/.test(before);
    const percent = /^\s*%/.test(after);
    const decimals = Math.max(
      fraction.length,
      (money && value < 100) || percent ? 2 : 0,
    );
    const amount = Math.round(value * 10 ** decimals);
    if (percent && value >= 100) continue;
    hits.push({
      key: index + "-" + start,
      start,
      raw,
      amount,
      decimals,
      money,
      percent,
    });
  }
  return hits;
}
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
function form(n: number) {
  const d = n % 10;
  return n % 100 >= 11 && n % 100 <= 14
    ? 3
    : d === 1
      ? 1
      : d >= 2 && d <= 4
        ? 2
        : 3;
}
export function replacement(hit: NumberHit, percent: number, variant: number) {
  const { amount, decimals, raw } = hit;
  const scale = 10 ** decimals,
    limit = Math.floor((amount * percent) / 100);
  if (!variant || !limit) return raw;
  // An equal figure in another headline or paragraph gets the same value.
  const seed = hash(
    [amount, decimals, hit.money, hit.percent, Math.ceil(variant / 2)].join(
      "/",
    ),
  );
  const dir = (variant % 2 ? 1 : -1) * (seed % 2 ? 1 : -1);
  const preserveForm = !decimals && !hit.money && !hit.percent;
  // Scale a stable variant weight with the slider, keeping each pair on opposite sides.
  const bound =
    hit.percent && dir > 0 ? Math.min(limit, 100 * scale - amount) : limit;
  if (bound < 1) return raw;
  const target = Math.max(
    1,
    Math.round(bound * (0.5 + (seed >>> 1) / 2 ** 32)),
  );
  for (let distance = 0; distance <= 20; distance++) {
    for (const offset of distance
      ? [target - distance, target + distance]
      : [target]) {
      if (offset < 1 || offset > bound) continue;
      const result = amount + dir * offset;
      if (preserveForm && form(result) !== form(amount)) continue;
      const fraction = String(result % scale)
        .padStart(decimals, "0")
        .replace(/0+$/, "");
      const separator = raw.match(/\s/)?.[0];
      const whole = String(Math.floor(result / scale));
      return (
        (separator
          ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
          : whole) +
        (fraction ? (raw.includes(".") ? "." : ",") + fraction : "")
      );
    }
  }
  return raw;
}
export function renderRow(
  row: NewsRow,
  hits: NumberHit[],
  excluded: Set<string>,
  percent: number,
  variant: number,
) {
  let cursor = 0;
  const text = line(row),
    parts: { text: string; changed: boolean }[] = [];
  for (const hit of hits) {
    const value = excluded.has(hit.key)
      ? hit.raw
      : replacement(hit, percent, variant);
    parts.push(
      { text: text.slice(cursor, hit.start), changed: false },
      { text: value, changed: value !== hit.raw },
    );
    cursor = hit.start + hit.raw.length;
  }
  parts.push({ text: text.slice(cursor), changed: false });
  return parts;
}
export function assignedDay(plan: NewsPlan, index: number) {
  return (
    plan.start + (plan.mode === "all" ? 0 : Math.floor(index / plan.perDay))
  );
}
export function importedArticles(
  plan: PublishedNews,
  day: number,
  variant: number,
) {
  const excluded = new Set(plan.excluded);
  const rows = [];
  for (const [index, row] of plan.rows.entries()) {
    const d = assignedDay(plan, index);
    if (d > day) break;
    const full = renderRow(
      row,
      suggestions(row, index),
      excluded,
      plan.percent,
      variant,
    )
      .map((p) => p.text)
      .join("");
    const split = full.indexOf("\n");
    rows.push({
      id: firstImportId + plan.revision * 2000 + index,
      day_number: d,
      language: "ru",
      category: row.category,
      author: row.author,
      title: full.slice(0, split),
      content: full.slice(split + 1),
      published_at: publicationTime(plan.origin, d, "19:00"),
      reading_time: Math.ceil(row.body.length / 1100) + " мин",
    });
  }
  return rows;
}
