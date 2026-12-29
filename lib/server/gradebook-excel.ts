import ExcelJS from "exceljs";
import {
  type GroupReport,
  dateMSK,
  statusText,
  display,
  gradeRules,
  termLabel,
} from "../gradebook";

const fill = (argb: string): ExcelJS.Fill => ({
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF" + argb },
});
const navy = "17324D",
  teal = "106D69";
function band(row: ExcelJS.Row, color: string, size = 11) {
  row.height = 26;
  row.eachCell((c) => {
    c.fill = fill(color);
    c.font = { name: "Calibri", bold: true, size, color: { argb: "FFFFFFFF" } };
    c.alignment = { vertical: "middle", wrapText: true };
  });
}
function tab(
  book: ExcelJS.Workbook,
  name: string,
  title: string,
  note: string,
  labels: string[],
  widths: number[],
  freeze: number,
) {
  const sheet = book.addWorksheet(name, {
    views: [
      { state: "frozen", xSplit: freeze, ySplit: 3, showGridLines: false },
    ],
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });
  widths.forEach((width, i) => (sheet.getColumn(i + 1).width = width));
  for (const [i, caption] of [title, note].entries()) {
    const row = sheet.addRow([caption]);
    sheet.mergeCells(i + 1, 1, i + 1, Math.min(8, labels.length));
    band(row, i ? teal : navy, i ? 10 : 14);
    row.height = i ? 42 : 32;
  }
  const heading = sheet.addRow(labels);
  band(heading, navy);
  heading.height = 48;
  return sheet;
}
function stripe(row: ExcelJS.Row) {
  row.height = 27;
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.fill = fill(row.number % 2 ? "F0F6F8" : "FFFFFF");
    cell.alignment = { vertical: "middle", wrapText: true };
  });
}
function filter(sheet: ExcelJS.Worksheet) {
  if (sheet.rowCount > 3)
    sheet.autoFilter = {
      from: { row: 3, column: 1 },
      to: { row: sheet.rowCount, column: sheet.columnCount },
    };
}
export async function workbook(groups: GroupReport[], locale = "ru") {
  const t = (ru: string, en: string, zh: string) =>
    locale === "en" ? en : locale === "zh" ? zh : ru;
  const book = new ExcelJS.Workbook();
  book.creator = t("Катариум", "Catarium", "Catarium");
  book.calcProperties.fullCalcOnLoad = true;
  const timestamp =
    dateMSK(new Date().toISOString(), locale) +
    t(" МСК", " MSK", " 莫斯科时间");
  const summary = tab(
    book,
    t("Сводка", "Summary", "汇总"),
    t(
      "Катариум   /   Успеваемость   ·   ",
      "Catarium   /   Gradebook   ·   ",
      "Catarium   /   成绩册   ·   ",
    ) + timestamp,
    gradeRules(locale),
    [
      t("Лист", "Sheet", "工作表"),
      t("Группа", "Group", "小组"),
      t("Семестр", "Semester", "学期"),
      t("Студенты", "Students", "学生"),
      t("Задания", "Assignments", "作业"),
      t("Оценено", "Graded", "已评分"),
      t("Средний балл", "Average grade", "平均分"),
      t("Долги", "Overdue", "逾期未交"),
      t("На проверке", "Under review", "待批阅"),
    ],
    [15, 32, 23, 14, 14, 14, 16, 13, 18],
    2,
  );
  const detail = tab(
    book,
    t("Работы", "Submissions", "作业明细"),
    t("Все работы   /   ", "All submissions   /   ", "全部作业   /   ") +
      timestamp,
    t(
      "Используйте фильтры по группе, статусу и долгу. Время указано по Москве. Для каждого задания показана последняя попытка.",
      "Filter by group, status or overdue work. All times are Moscow time. Only the latest attempt is shown.",
      "可按小组、状态或逾期情况筛选。时间为莫斯科时间。每份作业仅显示最近一次提交。",
    ),
    [
      t("Группа", "Group", "小组"),
      t("Семестр", "Semester", "学期"),
      t("Студент", "Student", "学生"),
      t("Вариант", "Variant", "版本"),
      "№",
      t("Задание", "Assignment", "作业"),
      t("Срок", "Due", "截止"),
      t("Статус", "Status", "状态"),
      t("Оценка", "Grade", "成绩"),
      t("Долг", "Overdue", "逾期"),
      t("Попытка", "Attempt", "提交次数"),
      t("Сдано", "Submitted", "已提交"),
      t("С опозданием", "Late", "迟交"),
      t("Проверено", "Reviewed", "已批阅"),
      t("Комментарий", "Feedback", "评语"),
    ],
    [28, 21, 26, 12, 8, 48, 22, 21, 12, 11, 12, 22, 15, 22, 50],
    3,
  );
  for (const [index, g] of groups.entries()) {
    const name = t("Группа ", "Group ", "小组 ") + (index + 1),
      term = termLabel(g.term, locale);
    const overview = summary.addRow([
      name,
      g.name,
      term,
      g.students.length,
      g.works.length,
      g.graded,
      g.average,
      g.debts,
      g.pending,
    ]);
    stripe(overview);
    overview.getCell(7).numFmt = "0.00";
    const sheet = tab(
      book,
      name,
      g.name + "   /   " + term,
      gradeRules(locale),
      [
        t("Студент", "Student", "学生"),
        t("Вариант", "Variant", "版本"),
        t("Средний балл", "Average grade", "平均分"),
        t("Долги", "Overdue", "逾期未交"),
        t("На проверке", "Under review", "待批阅"),
        ...g.works.map(
          (w, i) =>
            i +
            1 +
            ". " +
            w.title +
            "\n" +
            dateMSK(w.due, locale) +
            t(" МСК", " MSK", " 莫斯科时间"),
        ),
      ],
      [30, 13, 17, 13, 15, ...g.works.map(() => 29)],
      2,
    );
    sheet.getRow(3).height = 84;
    for (const s of g.students) {
      const row = sheet.addRow([
        s.login,
        s.variant,
        s.average,
        s.debts,
        s.pending,
        ...s.cells.map((c) => display(c, locale)),
      ]);
      stripe(row);
      if (s.graded) {
        const avg = row.getCell(3);
        avg.value = {
          formula:
            "ROUND(AVERAGE(F" +
            row.number +
            ":" +
            row.getCell(5 + s.cells.length).address +
            "),2)",
          result: s.average!,
        };
        avg.numFmt = "0.00";
      }
      s.cells.forEach((c, i) => {
        const w = g.works[i];
        const cell = row.getCell(i + 6);
        cell.fill = fill(
          c.debt
            ? "FCE1DF"
            : c.grade !== null
              ? "D9F2EA"
              : c.state === "submitted"
                ? "DFEEFF"
                : "F4F6F8",
        );
        cell.alignment = {
          horizontal: "center",
          vertical: "middle",
          wrapText: true,
        };
        const line = detail.addRow([
          g.name,
          term,
          s.login,
          s.variant,
          i + 1,
          w.title,
          dateMSK(w.due, locale),
          statusText(c.state, locale),
          c.grade,
          c.debt ? t("Да", "Yes", "是") : t("Нет", "No", "否"),
          c.attempt,
          c.submitted ? dateMSK(c.submitted, locale) : null,
          c.submitted
            ? c.late
              ? t("Да", "Yes", "是")
              : t("Нет", "No", "否")
            : null,
          c.reviewed ? dateMSK(c.reviewed, locale) : null,
          c.comment,
        ]);
        stripe(line);
        if (c.debt) line.getCell(10).fill = fill("FCE1DF");
      });
    }
    filter(sheet);
    if (g.students.length) {
      const footer = sheet.addRow([
        t("По группе", "Group total", "小组合计"),
        g.students.length,
        g.average,
        g.debts,
        g.pending,
        ...g.works.map((w) => w.average ?? "—"),
      ]);
      band(footer, teal);
      footer.getCell(3).numFmt = "0.00";
      g.works.forEach((_, i) => {
        footer.getCell(6 + i).numFmt = "0.00";
      });
    }
  }
  filter(summary);
  filter(detail);
  return book.xlsx.writeBuffer();
}
