import ExcelJS from "exceljs";
import { inspectArchive } from "./course-upload";
import {
  MaterialError,
  readonlyField,
  type View,
  type Selector,
  input,
} from "./course-revision";
import { languages } from "./course-data";

function content(view: View, key: Selector) {
  const item = view.rows.find(
    (x) => x.kind === key.kind && x.id === key.id && x.choice === key.choice,
  );
  if (!item) readonlyField("id");
  const fields =
    item.kind === "News" ? (["title", "body"] as const) : (["body"] as const);
  const meta = [
    [
      "schema_version",
      "course_id",
      "base_revision",
      "section",
      "id",
      "choice",
      "day",
      "revision",
    ],
    [
      "1",
      view.group,
      view.baseRevision,
      item.kind,
      item.id,
      String(item.choice),
      String(item.day),
      String(view.revision),
    ],
  ];
  const refs = [["kind", "id", "name"], ...view.references];
  const rows = [
    [
      "id",
      "day",
      "author_role",
      ...fields.flatMap((f) => languages.map((l) => f + "_" + l)),
    ],
    [
      item.id,
      String(item.day),
      item.role,
      ...fields.flatMap((f) =>
        languages.map((l) =>
          f === "title" && "title" in item[l] ? item[l].title : item[l].body,
        ),
      ),
    ],
  ];
  return { Meta: meta, References: refs, [item.kind]: rows };
}
export async function rowBook(view: View, key: Selector) {
  const book = new ExcelJS.Workbook();
  for (const [name, data] of Object.entries(content(view, key))) {
    const sheet = book.addWorksheet(name);
    sheet.addRows(data);
    sheet.getRow(1).font = { bold: true };
    sheet.columns.forEach((col, i) => {
      col.width = i < 3 ? 30 : 55;
      col.alignment = { wrapText: true, vertical: "top" };
    });
    sheet.views = [{ state: "frozen", ySplit: 1 }];
  }
  return new Uint8Array(await book.xlsx.writeBuffer());
}
function invalid(): never {
  throw new MaterialError(422, "file", "INVALID");
}
// Only accept the three-sheet, single-record pilot workbook. Rebuild reference cells on the server.
export async function readRow(file: File, view: View, key: Selector) {
  const bytes = await file.arrayBuffer();
  const data = content(view, key);
  try {
    const book = await checkedBook(bytes);
    if (book.worksheets.length !== 3) invalid();
    const result = {
      kind: key.kind,
      id: key.id,
      choice: key.choice,
      ru: {},
      en: {},
      zh: {},
    } as Record<string, unknown>;
    for (const [name, expected] of Object.entries(data)) {
      const sheet = book.getWorksheet(name);
      if (
        !sheet ||
        sheet.rowCount !== expected.length ||
        sheet.columnCount !== expected[0].length
      )
        readonlyField(name);
      for (const [i, row] of expected.entries())
        for (const [j, value] of row.entries()) {
          const cell = sheet.getCell(i + 1, j + 1),
            column = expected[0][j];
          const path = name + "." + column + "[" + (i + 1) + "]";
          const field = /^(title|body)_(ru|en|zh)$/.exec(column);
          if (i === 1 && field && name === key.kind) {
            if (typeof cell.value !== "string")
              throw new MaterialError(422, path, "INVALID");
            (result[field[2]] as Record<string, string>)[field[1]] = cell.value;
          } else if (cell.value !== value) readonlyField(path);
        }
    }
    return input.parse(result);
  } catch (error) {
    if (error instanceof MaterialError) throw error;
    invalid();
  }
}

export async function checkedBook(bytes: ArrayBuffer) {
  await inspectArchive(bytes);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  return book;
}
