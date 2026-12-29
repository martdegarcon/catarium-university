import ExcelJS from "exceljs";
import {
  columns,
  numeric,
  sheets,
  type Sheet,
  type Scope,
  type Catalogue,
  type Fields,
  type Issue,
  type Lang,
} from "../course-exchange";
import { fileBytes, cellLimit, rowLimit } from "./course-upload";
import { checkedBook } from "./course-row-book";
import { MaterialError } from "./course-revision";

const messages = {
  INVALID: ["Неверное значение", "Invalid value", "无效值"],
  FILE: ["Неверный формат файла", "Invalid file format", "文件格式无效"],
  HEADER: [
    "Пропущена или неизвестна колонка",
    "Missing or unknown column",
    "缺少列或列未知",
  ],
  DUPLICATE: ["Повтор значения", "Duplicate value", "值重复"],
  TEXT: ["Требуется текст", "Text required", "需要文本"],
  REQUIRED: ["Обязательное поле", "Required field", "必填字段"],
  READ_ONLY: ["Поле защищено", "Read-only field", "只读字段"],
  REF: [
    "Ссылка недоступна на эту дату",
    "Reference unavailable on this date",
    "此日期的引用不可用",
  ],
  RANGE: [
    "Значение вне допустимого периода или диапазона",
    "Outside allowed range",
    "超出范围",
  ],
  NUMBER: ["Проверьте число", "Check number format", "请检查数字格式"],
  DATE: [
    "Нужна дата первого числа месяца в формате YYYY-MM-DD",
    "Use the first day of the month, YYYY-MM-DD",
    "请按 YYYY-MM-DD 格式填写月初日期",
  ],
  TOKENS: [
    "Проверьте переменные в переводах и ссылки",
    "Check translation variables and references",
    "请检查翻译变量和引用",
  ],
  CYCLE: ["Цикл в показателях", "Metric dependency cycle", "指标存在循环依赖"],
  CONFLICT: [
    "Редакция изменилась. Загрузите актуальный шаблон.",
    "Revision changed. Download the latest template.",
    "版本已更改，请下载最新模板。",
  ],
  FORBIDDEN: ["Нет доступа", "Access denied", "无权访问"],
  NOT_FOUND: ["Курс не найден", "Course not found", "未找到课程"],
  UNAVAILABLE: [
    "Материалы временно недоступны",
    "Temporarily unavailable",
    "暂时不可用",
  ],
};
export class Issues {
  errors: Issue[] = [];
  constructor(public lang: Lang) {}
  add(sheet: string, row: number, column: string, code: keyof typeof messages) {
    const message =
      messages[code][this.lang === "ru" ? 0 : this.lang === "en" ? 1 : 2];
    this.errors.push({ sheet, row, column, code, message });
  }
}
export type Entry = { sheet: Sheet; row: number; fields: Fields };
const metadata = (c: Catalogue, s: Scope, csv: boolean): Fields => ({
  schema_version: [
    "materials",
    "Companies",
    "Jobs",
    "Production",
    "LaborNews",
  ].includes(s.section)
    ? "2"
    : "1",
  course_id: s.group,
  base_revision: c.revision,
  ...(!csv ? { from_day: String(s.from_day), to_day: String(s.to_day) } : {}),
  section: s.section,
});
const escape = (x: string) => (/^\s*[=+\-@]|^'/.test(x) ? "'" + x : x);
const unescape = (x: string) => (/^'(?:'|\s*[=+\-@])/.test(x) ? x.slice(1) : x);
function csvLine(fields: string[]) {
  return fields
    .map((x) => (/[;"\n\r]/.test(x) ? '"' + x.replaceAll('"', '""') + '"' : x))
    .join(";");
}
export async function encode(c: Catalogue, s: Scope, format: "csv" | "xlsx") {
  const list = sheets(s.section);
  if (format === "csv") {
    if (list.length !== 1) throw new MaterialError(400, "section", "INVALID");
    const key = list[0],
      meta = metadata(c, s, true),
      cols = columns(key);
    const rows = [csvLine([...Object.keys(meta), ...cols])];
    for (const data of c.rows[key])
      rows.push(
        csvLine([
          ...Object.values(meta),
          ...cols.map((f) => (numeric.has(f) ? data[f] : escape(data[f]))),
        ]),
      );
    return new TextEncoder().encode("\ufeff" + rows.join("\r\n") + "\r\n");
  }
  const book = new ExcelJS.Workbook(),
    meta = metadata(c, s, false);
  function sheet(name: string, cols: string[], rows: Fields[]) {
    const sh = book.addWorksheet(name);
    const header = sh.addRow(cols);
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF155654" },
    };
    header.height = 24;
    for (const data of rows)
      sh.addRow(
        cols.map((f) =>
          data[f] && numeric.has(f) ? Number(data[f]) : data[f],
        ),
      );
    sh.views = [{ state: "frozen", ySplit: 1, xSplit: 1 }];
    if (name !== "Meta")
      sh.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: cols.length },
      };
    sh.columns.forEach((col, i) => {
      col.width = /_(ru|zh|en)$/.test(cols[i])
        ? 46
        : cols[i].includes("id")
          ? 40
          : 19;
      col.alignment = { wrapText: true, vertical: "top" };
      if (!numeric.has(cols[i])) col.numFmt = "@";
    });
  }
  sheet("Meta", Object.keys(meta), [meta]);
  for (const key of new Set<Sheet>(["References", ...list]))
    sheet(key, columns(key), c.rows[key]);
  return new Uint8Array(await book.xlsx.writeBuffer());
}
type Grid = { num: number; cells: (string | number)[] }[];
function bad(): never {
  throw new MaterialError(422, "file", "FILE");
}
function csvGrid(bytes: ArrayBuffer) {
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const grid: Grid = [];
  let line = 1,
    record = 1;
  let cell = "",
    row: string[] = [],
    quoted = false,
    end = false;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === "\n") line++;
      if (ch === undefined) bad();
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') {
        i++;
        cell += '"';
      } else {
        quoted = false;
        end = true;
      }
    } else if (ch === ";" || ch === "\r" || ch === "\n" || ch === undefined) {
      row.push(cell);
      cell = "";
      end = false;
      if (row.length > 64) bad();
      if (ch !== ";") {
        if (ch === "\r" && text[++i] !== "\n") bad();
        if (row.length !== 1 || row[0] !== "")
          grid.push({ num: record, cells: row });
        record = ++line;
        if (grid.length > rowLimit + 1)
          throw new MaterialError(413, "file", "INVALID");
        row = [];
      }
    } else if (end || ch === "\0") bad();
    else if (ch === '"') {
      if (cell) bad();
      quoted = true;
    } else cell += ch;
    if (cell.length > cellLimit)
      throw new MaterialError(413, "file", "INVALID");
  }
  return grid;
}
function headers(
  sheet: string,
  grid: Grid,
  expected: string[],
  issues: Issues,
) {
  const cols = (grid[0]?.cells ?? []).map(String);
  for (const [i, col] of cols.entries()) {
    if (!expected.includes(col))
      issues.add(sheet, 1, col || String(i + 1), "HEADER");
    if (cols.indexOf(col) !== i) issues.add(sheet, 1, col, "DUPLICATE");
  }
  for (const col of expected)
    if (!cols.includes(col)) issues.add(sheet, 1, col, "HEADER");
  return cols;
}
function parseGrid(
  sheet: Sheet | "Meta",
  grid: Grid,
  meta: Fields,
  c: Catalogue,
  issues: Issues,
  csv: boolean,
): Entry[] {
  const count = issues.errors.length;
  const cols = headers(
    sheet,
    grid,
    [...Object.keys(meta), ...(sheet === "Meta" ? [] : columns(sheet))],
    issues,
  );
  if (count !== issues.errors.length) return [];
  if (sheet === "Meta" && grid.length !== 2)
    issues.add(sheet, 2, "schema_version", "INVALID");
  const entries: Entry[] = [];
  for (const { cells, num } of grid.slice(1)) {
    if (cells.length > cols.length || (csv && cells.length !== cols.length)) {
      issues.add(sheet, num, "row", "HEADER");
      continue;
    }
    const fields: Fields = {};
    for (const [i, col] of cols.entries()) {
      const raw = cells[i] ?? "";
      if (
        typeof raw === "number" &&
        !numeric.has(col) &&
        !["from_day", "to_day", "schema_version"].includes(col)
      )
        issues.add(sheet, num, col, "TEXT");
      const value = String(raw);
      if (Object.hasOwn(meta, col)) {
        if (value !== meta[col])
          issues.add(
            sheet,
            num,
            col,
            col === "base_revision" ? "CONFLICT" : "READ_ONLY",
          );
      } else fields[col] = csv && !numeric.has(col) ? unescape(value) : value;
    }
    if (sheet !== "Meta") entries.push({ sheet, row: num, fields });
  }
  if (sheet === "References") {
    const refs = new Map(c.rows.References.map((r) => [r.id, r]));
    for (const item of entries) {
      const expected = refs.get(item.fields.id);
      if (!expected) {
        issues.add(sheet, item.row, "id", "READ_ONLY");
        continue;
      }
      for (const col of columns(sheet))
        if (expected[col] !== item.fields[col])
          issues.add(sheet, item.row, col, "READ_ONLY");
      refs.delete(item.fields.id);
    }
    if (refs.size) issues.add(sheet, 1, "id", "READ_ONLY");
    return [];
  }
  return entries;
}
export async function decode(
  bytes: ArrayBuffer,
  format: "xlsx" | "csv",
  c: Catalogue,
  s: Scope,
  issues: Issues,
) {
  if (bytes.byteLength > fileBytes)
    throw new MaterialError(413, "file", "INVALID");
  const list = sheets(s.section);
  try {
    if (format === "csv") {
      if (list.length !== 1) bad();
      return parseGrid(
        list[0],
        csvGrid(bytes),
        metadata(c, s, true),
        c,
        issues,
        true,
      );
    }
    const book = await checkedBook(bytes);
    const required = new Set(["Meta", "References", ...list]);
    for (const sh of book.worksheets)
      if (!required.has(sh.name)) issues.add(sh.name, 1, "sheet", "INVALID");
    let total = 0;
    const out: Entry[] = [];
    for (const key of required) {
      const sh = book.getWorksheet(key);
      if (!sh) {
        issues.add(key, 1, "sheet", "REQUIRED");
        continue;
      }
      const grid: Grid = [];
      sh.eachRow((r, num) => {
        if (r.cellCount > 64) bad();
        const cells = Array.from({ length: r.cellCount }, (_, i) => {
          const v = r.getCell(i + 1).value ?? "";
          if (typeof v !== "string" && typeof v !== "number") {
            issues.add(key, num, String(grid[0]?.cells[i] ?? i + 1), "INVALID");
            return "";
          }
          if (String(v).length > cellLimit) bad();
          return v;
        });
        if (cells.some((v) => v !== "")) grid.push({ num, cells });
      });
      if (grid[0]?.num !== 1) issues.add(key, 1, "header", "HEADER");
      if (key !== "Meta" && key !== "References")
        total += Math.max(0, grid.length - 1);
      if (total > rowLimit) bad();
      out.push(
        ...parseGrid(
          key as Sheet | "Meta",
          grid,
          key === "Meta" ? metadata(c, s, false) : {},
          c,
          issues,
          false,
        ),
      );
    }
    return out;
  } catch (e) {
    if (e instanceof MaterialError) throw e;
    bad();
  }
}
