import { DatabaseSync } from "node:sqlite";
import { mkdtemp, readFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { textCell, describe, names, type DataRow } from "../my-data";
import { tables, type Table } from "../homework-builder";
export function csv(rows: DataRow[], fields: string[]) {
  const line = (values: (string | number)[]) =>
    values
      .map(
        (v) =>
          '"' +
          (typeof v === "number"
            ? String(v).replace(".", ",")
            : v.replace(/^[\s]*[=+@-]/, "' $&")
          ).replaceAll('"', '""') +
          '"',
      )
      .join(";");
  return (
    "\uFEFF" +
    [
      line(fields),
      ...rows.map((r) =>
        line(
          fields.map((f) =>
            typeof r[f] === "number" ? (r[f] as number) : textCell(r[f]),
          ),
        ),
      ),
    ].join("\r\n")
  );
}
// Shares are supplied as their original ratio, never as a formatted string.
export async function excel(
  rows: DataRow[],
  fields: string[],
  formats: Readonly<Record<string, "count" | "share" | "number">> = {},
) {
  const { default: Excel } = await import("exceljs");
  const book = new Excel.Workbook(),
    sheet = book.addWorksheet("Выборка", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
  sheet.columns = fields.map((header) => ({
    header,
    width: Math.min(50, Math.max(18, header.length + 5)),
  }));
  for (const r of rows) {
    const row = sheet.addRow(
      fields.map((f) =>
        Array.isArray(r[f]) ? textCell(r[f]) : (r[f] ?? null),
      ),
    );
    row.eachCell((cell, index) => {
      if (typeof cell.value !== "number") return;
      const kind = formats[fields[index - 1]];
      cell.numFmt =
        kind === "share"
          ? "0.00%"
          : kind === "count" || Number.isInteger(cell.value)
            ? "0"
            : "0.00";
    });
  }
  sheet.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF125F60" },
    };
  });
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: rows.length + 1, column: fields.length },
  };
  return new Uint8Array(await book.xlsx.writeBuffer());
}
const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"';
export async function archive(
  table: (name: Table) => DataRow[],
  stamp: string,
) {
  const dir = await mkdtemp(join(tmpdir(), "catarium-")),
    path = join(dir, "data.sqlite");
  const zip = new JSZip(),
    dictionary: DataRow[] = [];
  try {
    const db = new DatabaseSync(path);
    try {
      db.exec("PRAGMA journal_mode=MEMORY;BEGIN");
      for (const n of names) {
        const rows = table(n),
          fields = describe(rows);
        if (!rows.length) {
          dictionary.push({
            Таблица: n,
            Название: tables[n],
            Строк: 0,
            Поле: null,
            Тип: null,
            Единица: null,
          });
          continue;
        }
        for (const field of fields)
          dictionary.push({
            Таблица: n,
            Название: tables[n],
            Строк: rows.length,
            Поле: field.name,
            Тип: field.kind,
            Единица: field.unit,
          });
        zip.file(
          n + ".csv",
          csv(
            rows,
            fields.map((f) => f.name),
          ),
        );
        db.exec(
          "CREATE TABLE " +
            quote(n) +
            " (" +
            fields
              .map(
                (f) =>
                  quote(f.name) + (f.kind === "Число" ? " NUMERIC" : " TEXT"),
              )
              .join(",") +
            ")",
        );
        const stmt = db.prepare(
          "INSERT INTO " +
            quote(n) +
            " VALUES (" +
            fields.map(() => "?").join(",") +
            ")",
        );
        for (const row of rows)
          stmt.run(
            ...fields.map(({ name }) => {
              const v = row[name];
              return v == null ? null : Array.isArray(v) ? textCell(v) : v;
            }),
          );
      }
      db.exec("COMMIT");
    } finally {
      db.close();
    }
    zip.file("data.sqlite", await readFile(path));
  } finally {
    await unlink(path).catch(() => {});
    await rmdir(dir);
  }
  zip.file("dictionary.csv", csv(dictionary, Object.keys(dictionary[0])));
  zip.file(
    "README.txt",
    stamp +
      "\nCSV в UTF-8. Разделитель полей — точка с запятой, десятичный знак — запятая. Списки разделены |. Пустое поле — значение отсутствует. В dictionary.csv перечислены поля и единицы. Таблицы без строк на этот день перечислены только в словаре. ID применимы внутри варианта семестра. Сюжет соответствует номеру протокола.\nОткройте data.sqlite в SQLite или запустите python3 example.py в распакованной папке. Данные локальные, подключения к серверу нет.",
  );
  zip.file(
    "example.py",
    `import sqlite3
from pathlib import Path

path = Path(__file__).with_name("data.sqlite")
db = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)
for row in db.execute('SELECT "Имя" FROM people LIMIT 5'):
    print(row)
db.close()
`,
  );
  return zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 1 },
  });
}
