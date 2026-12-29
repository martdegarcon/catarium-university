import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { courseDate, courseDay } from "../lib/course-calendar";
import { exampleNews, readNews } from "../lib/server/news-book";
import {
  importedArticles,
  suggestions,
  renderRow,
  replacement,
  type PublishedNews,
} from "../lib/news-import";

async function test() {
  const rows = await readNews((await exampleNews()).slice().buffer);
  assert.equal(rows.length, 3);
  for (const lang of ["en", "zh"]) {
    const samples = await readNews((await exampleNews(lang)).slice().buffer);
    assert.equal(samples.length, 3);
    assert(!/[А-Яа-яЁё]/.test(JSON.stringify(samples)));
    assert(samples.every((r) => r.title && r.body && r.author && r.category));
  }
  const testRow = {
    title: "Открытие 12.05.2027 в 09:00",
    body: "С 2026-10-11 по 14 мая 2027 года. № 345. Закон № 123-ФЗ. +7 (495) 555-12-34. https://example.test/?id=389 50–70 мест. 300 мест, 15 млн, 7,5%.",
    author: "",
    category: "",
  };
  assert.deepEqual(
    suggestions(testRow, 0).map((h) => h.raw),
    ["300", "15", "7,5"],
  );
  const origin = "2026-12-18";
  for (let i = 1; i <= 180; i++)
    assert.equal(courseDay(origin, courseDate(origin, i)), i);
  assert.equal(courseDate(origin, 31), "2027-01-17");
  assert.equal(courseDay("2024-02-28", "2024-03-01"), 3);
  assert.equal(courseDay(origin, ""), 0);
  const plan: PublishedNews = {
    origin,
    rows,
    mode: "gradual",
    start: 10,
    perDay: 1,
    source: "mixed",
    percent: 10,
    excluded: [],
    revision: 1,
  };
  assert.deepEqual(importedArticles(plan, 9, 1), []);
  assert.equal(importedArticles(plan, 11, 1).length, 2);
  assert.equal(importedArticles({ ...plan, mode: "all" }, 10, 2).length, 3);
  assert.equal(importedArticles({ ...plan, perDay: 2 }, 10, 2).length, 2);
  const first = rows[0];
  const hits = suggestions(first, 0);
  assert.deepEqual(
    hits.map((h) => h.raw),
    ["300", "300", "15"],
  );
  assert.notEqual(replacement(hits[0], 10, 1), replacement(hits[0], 5, 1));
  assert.notEqual(replacement(hits[0], 10, 1), replacement(hits[0], 10, 2));
  for (let v = 1; v <= 100; v++) {
    const a = importedArticles(plan, 10, v)[0];
    assert.equal(
      a.title + "\n" + a.content,
      renderRow(first, hits, new Set(), 10, v)
        .map((p) => p.text)
        .join(""),
    );
    assert.deepEqual(importedArticles(plan, 180, v)[0], a);
    assert.equal(a.title.match(/\d+/)?.[0], a.content.match(/\d+/)?.[0]);
    assert.ok(a.content.includes("12 мая 2027"));
    for (const h of hits) {
      assert.equal(replacement(h, 0, v), h.raw);
      for (let n = 1; n <= 30; n++) {
        const value = Number(replacement(h, n, v).replace(",", "."));
        assert.ok(
          Math.abs(value - Number(h.raw)) <= (Number(h.raw) * n) / 100 + 1e-8,
        );
      }
    }
    const excluded = hits.map((h) => h.key);
    assert.equal(
      importedArticles({ ...plan, excluded }, 11, v)[0].content,
      first.body,
    );
  }
  const book = new ExcelJS.Workbook();
  const ws = book.addWorksheet("Лист1");
  ws.addRows([
    ["Текст", "Заголовок"],
    ["Без чисел", "Проба"],
  ]);
  const read = async () =>
    readNews(new Uint8Array(await book.xlsx.writeBuffer()).buffer);
  assert.equal((await read())[0].title, "Проба");
  ws.getCell("B2").value = { formula: "1+1", result: 2 };
  await assert.rejects(read);
  ws.getCell("B1").value = "Цена";
  await assert.rejects(read);
  console.log(
    "News XLSX, dates, schedules, bounds and preview match for 100 variants",
  );
}
void test();
