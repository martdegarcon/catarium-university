// Read-only round trip for the admin's Excel workbooks on a new installation.
import { catalogMessage } from "../lib/server/catalog-message";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { db } from "../lib/server/db";
import { collection } from "../lib/server/catalog-data";
import { lookups } from "../lib/server/catalog-add";
import { workbook, addWorkbook, edits } from "../lib/server/catalog-book";

async function run() {
  for (const lang of ["en", "zh"] as const) {
    const message = catalogMessage(
      "Politicians · строка 20 · birthday · Проверьте дату в формате ГГГГ-ММ-ДД.",
      lang,
    );
    assert.match(message, /Politicians.*20.*birthday.*YYYY-MM-DD/);
    assert.doesNotMatch(message, /[а-яА-Я]/);
    assert.ok(
      catalogMessage(
        "В книге нет ссылки на файл «Тест.png». Впишите имя в колонку изображения.",
        lang,
      ).includes("Тест.png"),
    );
  }
  const c = await db().connect();
  try {
    await c.query(
      "BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY",
    );
    const { tables, settings } = await collection(c, "Politicians");
    assert.equal(tables[0].rows.length, 361);
    for (const lang of ["ru", "en", "zh"]) {
      const refs = await lookups(c, tables[0].source, settings, lang);
      for (const add of [false, true]) {
        const bytes = add
          ? await addWorkbook(tables[0], refs, lang)
          : await workbook("Politicians", tables, lang);
        const book = new ExcelJS.Workbook();
        await book.xlsx.load(bytes.slice().buffer);
        assert.equal(
          book.worksheets[0].name,
          (
            { ru: "Памятка", en: "Instructions", zh: "填写说明" } as Record<
              string,
              string
            >
          )[lang],
        );
        if (lang !== "ru")
          assert(
            !/[А-Яа-яЁё]/.test(
              JSON.stringify(book.worksheets[0].getSheetValues()),
            ),
          );
        const sheet = book.getWorksheet("Politicians")!;
        const index = sheet.getRow(1).values;
        assert(Array.isArray(index));
        if (add) {
          const example = book.worksheets[2];
          sheet.addRow(example.getRow(2).values);
          assert.throws(
            () => edits(book, "Politicians", tables, true),
            /повторена/,
          );
          sheet.getRow(2).getCell(index.indexOf("name")).value =
            "Fresh test record";
          assert.equal(edits(book, "Politicians", tables, true).length, 1);
        } else {
          assert.equal(edits(book, "Politicians", tables).length, 0);
          sheet.getRow(2).getCell(index.indexOf("name")).value = "Test record";
          assert.deepEqual(
            edits(book, "Politicians", tables).map((x) => x.changed),
            [["name"]],
          );
        }
      }
    }
    console.log("Excel OK: ru/en/zh · update, add and protected columns");
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
}
run().finally(() => db().end());
