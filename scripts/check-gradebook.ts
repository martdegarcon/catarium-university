// pnpm exec jiti scripts/check-gradebook.ts
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import {
  gradeStatus,
  report,
  type Roster,
  type Attempt,
} from "../lib/gradebook";
import { workbook } from "../lib/server/gradebook-excel";
const attempt = (
  state: Attempt["state"],
  grade: number | null = null,
): Attempt => ({
  state,
  grade,
  attempt: 1,
  submitted: state === "draft" ? null : "2026-10-18T20:00:00Z",
  reviewed: null,
  comment: null,
});
async function main() {
  const correction = { ...attempt("draft"), attempt: 2 };
  assert.equal(gradeStatus(false, correction).state, "returned");
  assert.equal(gradeStatus(true, correction).debt, true);
  assert.equal(gradeStatus(false, attempt("draft")).state, "draft");
  const group: Roster = {
    name: "Поток 1",
    id: "x",
    term: "2026-2",
    works: Array.from({ length: 7 }, (_, i) => ({
      id: String(i),
      title: "Работа " + i,
      overdue: i !== 6,
      due: "2026-10-17T20:59:59Z",
    })),
    students: [
      {
        id: "a",
        login: "Первый",
        variant: 1,
        latest: {
          0: attempt("graded", 0),
          1: attempt("graded", 10),
          2: attempt("submitted"),
          3: attempt("returned"),
          4: attempt("draft"),
        },
      },
      {
        id: "b",
        login: "=2+2",
        variant: 2,
        latest: { 0: attempt("graded", 9) },
      },
      { id: "c", login: "Третий", variant: 3, latest: {} },
    ],
  };
  const g = report(group);
  assert.equal(g.average, 6.33);
  assert.equal(g.pending, 1);
  assert.equal(g.debts, 14);
  assert.equal(g.works[0].average, 4.5);
  assert.equal(g.students[0].average, 5);
  assert.equal(g.students[0].debts, 3);
  assert.equal(g.students[0].cells[2].late, true);
  assert.equal(g.students[0].cells[2].debt, false);
  assert.equal(g.students[2].average, null);
  assert.equal(g.works[6].debts, 0);
  const blank = report({
    ...group,
    id: "y",
    name: "Пустая",
    students: [],
    works: [],
  });
  const noWork = report({ ...group, id: "z", name: "Нет заданий", works: [] });
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await workbook([g, blank, noWork]));
  assert.equal(book.worksheets.length, 5);
  const sheet = book.worksheets[2];
  assert.equal(sheet.getCell("F4").value, 0);
  assert.equal(sheet.getCell("C4").result, 5);
  assert.equal(sheet.getCell("C6").value, null);
  assert.equal(sheet.getCell("A5").type, ExcelJS.ValueType.String);
  assert.equal(sheet.getCell("A5").value, "=2+2");
  assert.equal(book.worksheets[1].rowCount, 24);
  assert.equal(book.worksheets[0].getCell("H4").value, 14);
  for (const [lang, summary, detail, tab, yes] of [
    ["en", "Summary", "Submissions", "Group 1", "Yes"],
    ["zh", "汇总", "作业明细", "小组 1", "是"],
  ]) {
    const translated = new ExcelJS.Workbook();
    await translated.xlsx.load(await workbook([g], lang));
    assert.deepEqual(
      translated.worksheets.map((s) => s.name),
      [summary, detail, tab],
    );
    assert.equal(translated.worksheets[2].getCell("C4").result, 5);
    assert.equal(translated.worksheets[1].getCell("J7").value, yes);
  }
  console.log(
    "Gradebook OK: 3 groups, zeros, debts, ungraded, empty groups, Excel round trip",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
