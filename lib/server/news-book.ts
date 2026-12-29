import ExcelJS from "exceljs";
import { checkedBook } from "./course-row-book";
import { maxArticles, type NewsRow } from "../news-import";
import { z } from "zod";

export const rowSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1)
    .max(400)
    .regex(/^[^\r\n\0]+$/),
  body: z
    .string()
    .trim()
    .min(1)
    .max(32000)
    .regex(/^[^\0]+$/),
  author: z
    .string()
    .trim()
    .max(200)
    .regex(/^[^\0]*$/),
  category: z
    .string()
    .trim()
    .max(90)
    .regex(/^[^\0]*$/),
});
export class SheetIssue extends Error {}
export async function readNews(bytes: ArrayBuffer) {
  const book = await checkedBook(bytes);
  const sheet =
    book.worksheets.find((s) => /^(news|новости|新闻)$/iu.test(s.name)) ??
    book.worksheets[0];
  if (!sheet || sheet.columnCount > 100) throw new SheetIssue("header");
  const keys: Record<keyof NewsRow, RegExp> = {
    title:
      /^(заголовок( новости| статьи)?|название( новости| статьи)?|title(_ru)?|headline|标题)$/i,
    body: /^(текст( новости| статьи| публикации)?|новость|описание|содержание|статья|body(_ru)?|content(_ru)?|text|正文)$/i,
    author: /^(автор|источник|author(_ru)?|作者)$/i,
    category: /^(категория|рубрика|тема|category(_ru)?|分类)$/i,
  };
  const columns = new Map<keyof NewsRow, number>();
  sheet.getRow(1).eachCell((cell, n) => {
    for (const key of Object.keys(keys) as (keyof NewsRow)[]) {
      if (keys[key].test(cell.text.trim())) {
        if (columns.has(key)) throw new SheetIssue("duplicate");
        columns.set(key, n);
      }
    }
  });
  if (!columns.has("title") || !columns.has("body"))
    throw new SheetIssue("header");
  const rows: NewsRow[] = [];
  sheet.eachRow((row, num) => {
    if (num === 1) return;
    const get = (key: keyof NewsRow) => {
      const idx = columns.get(key);
      if (!idx) return "";
      const cell = row.getCell(idx);
      if (cell.value == null) return "";
      if (
        ![
          ExcelJS.ValueType.String,
          ExcelJS.ValueType.RichText,
          ExcelJS.ValueType.Number,
        ].includes(cell.type)
      )
        throw new SheetIssue(String(num));
      return cell.text.trim();
    };
    const title = get("title").replace(/[\r\n]+/g, " "),
      body = get("body"),
      author = get("author"),
      category = get("category");
    if (!title && !body && !author && !category) return;
    const parsed = rowSchema.safeParse({ title, body, author, category });
    if (!parsed.success) throw new SheetIssue(String(num));
    rows.push(parsed.data);
    if (rows.length > maxArticles) throw new SheetIssue("size");
  });
  if (!rows.length) throw new SheetIssue("empty");
  return rows;
}

export async function exampleNews(locale = "ru") {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet(
    locale === "zh" ? "新闻" : locale === "en" ? "News" : "Новости",
  );
  sheet.addRows(
    locale === "zh"
      ? [
          ["标题", "正文", "作者", "分类"],
          [
            "港口将新增300个岗位",
            "新码头将提供300个岗位，投资额为1500万KAT。计划于2027年5月12日开放。",
            "城市报",
            "经济",
          ],
          [
            "大学图书馆扩充馆藏",
            "目录新增860条录音。图书馆于09:00开放。",
            "编辑部",
            "文化",
          ],
          [
            "实习岗位开放申请",
            "已有480名学生申请。请将材料交到205室。",
            "城市新闻",
            "社会",
          ],
        ]
      : locale === "en"
        ? [
            ["Title", "Body", "Author", "Category"],
            [
              "Port to create 300 jobs",
              "The new terminal will create 300 jobs. Investment totals 15 million KAT. The terminal opens on 12 May 2027.",
              "City Gazette",
              "Economy",
            ],
            [
              "University expands library",
              "The catalogue now lists 860 additional recordings. The library opens at 09:00.",
              "News desk",
              "Culture",
            ],
            [
              "Internship applications open",
              "480 students have applied. Submit documents in room 205.",
              "City News",
              "Society",
            ],
          ]
        : [
            ["Заголовок", "Текст", "Автор", "Рубрика"],
            [
              "В порту откроют 300 рабочих мест",
              "Новый терминал создаст 300 рабочих мест. Инвестиции составят 15 млн KAT. Открытие запланировано на 12 мая 2027 года.",
              "Городская газета",
              "Экономика",
            ],
            [
              "Университет расширил библиотеку",
              "В каталог добавили 860 аудиозаписей. Библиотека открывается в 09:00.",
              "Редакция",
              "Культура",
            ],
            [
              "Открыт набор на стажировку",
              "Заявки подали 480 студентов. Документы можно передать в кабинет № 205.",
              "Новости города",
              "Общество",
            ],
          ],
  );
  sheet.columns.forEach((col, i) => {
    col.width = [44, 82, 26, 20][i];
    col.alignment = { wrapText: true, vertical: "middle" };
  });
  sheet.eachRow((r, n) => {
    r.height = n === 1 ? 26 : 48;
  });
  const h = sheet.getRow(1);
  h.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF086555" } };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  return new Uint8Array(await book.xlsx.writeBuffer());
}
