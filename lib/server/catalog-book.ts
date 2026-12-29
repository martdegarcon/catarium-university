import { registryLabel } from "@/lib/registry-label";
import { guideText, addTips, lookupRows } from "./catalog-guide";
import ExcelJS from "exceljs";
import type { Fields } from "../course-exchange";
import { checkedBook } from "./course-row-book";
import { checksum } from "./release-data";
import {
  code,
  sources,
  headers,
  editable,
  fail,
  type Edit,
  type Table,
} from "./catalog-sections";
import { addColumns, additions, instructions } from "./catalog-add";
import { extensions } from "./catalog-extensions";
import { cellLimit } from "./course-upload";

const schema = "catalog-1";
export const signature = (tables: Table[]) =>
  checksum(tables.map(({ source, rows }) => [source.name, rows]));
const banner = ["schema", "section", "revision"];
function style(row: ExcelJS.Row, locked: number) {
  row.height = 28;
  row.eachCell((c, k) => {
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: k <= locked ? "FF475569" : "FF096C65" },
    };
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.alignment = { vertical: "middle" };
  });
}
const numbers = new Set(
  "salary_min salary_max employee_count quantity average_salary funding authorized_capital balance net_profit amount opens closes day reveal_day sequence_number founded_year children profit_delta pay_delta".split(
    " ",
  ),
);
export async function workbook(scope: string, tables: Table[], lang = "ru") {
  const t = guideText(lang);
  const book = new ExcelJS.Workbook();
  const guide = book.addWorksheet(t("Памятка", "Instructions", "填写说明"));
  const meta = book.addWorksheet("Meta");
  style(meta.addRow(scope === "all" ? [...banner, "sections"] : banner), 4);
  const metaRow = meta.addRow([schema, scope, signature(tables)]);
  if (scope === "all")
    metaRow.getCell(4).value = JSON.stringify(
      Object.fromEntries(tables.map((t) => [t.source.name, signature([t])])),
    );
  meta.columns.forEach((c, i) => (c.width = i === 2 ? 76 : 23));
  style(
    guide.addRow([
      t("Лист", "Sheet", "工作表"),
      t("Раздел", "Section", "分区"),
      t("Строк", "Rows", "行数"),
      t(
        "Поля связи и служебные поля · не менять",
        "Linked and system fields · keep unchanged",
        "关联字段和系统字段 · 请勿修改",
      ),
      t("Файл изображения", "Image file", "图片文件"),
    ]),
    0,
  );
  for (const { source: s, rows } of tables) {
    const cols = headers(s),
      locked = s.keys.length + s.locked.length;
    guide.addRow([
      s.name,
      registryLabel(s.title, lang),
      rows.length,
      cols.slice(0, locked).join(", "),
      s.picture ?? "",
    ]);
    const sh = book.addWorksheet(s.name);
    style(sh.addRow(cols), locked);
    for (const r of rows) {
      const row = sh.addRow(
        cols.map((col) =>
          r[col] && numbers.has(col) ? Number(r[col]) : (r[col] ?? ""),
        ),
      );
      row.height = 40;
    }
    sh.views = [{ state: "frozen", xSplit: 1, ySplit: 1 }];
    sh.columns.forEach((c, i) => {
      const k = cols[i];
      c.width = numbers.has(k)
        ? 18
        : k.includes("id")
          ? 40
          : /title|name|content|body|^ru$|^en$|^zh$|description|labels|requirements|text|statement/.test(
                k,
              )
            ? 52
            : 27;
      c.alignment = { vertical: "top", wrapText: true };
      if (!numbers.has(k)) c.numFmt = "@";
    });
  }
  guide.addRow([]);
  for (const line of [
    t(
      "Для правки одного листа выберите его раздел при загрузке. Все остальные листы общей книги будут пропущены.",
      "Select a section at upload to apply just that sheet. Other sheets will be skipped.",
      "上传时选择分区，只处理对应的工作表，其余工作表将被跳过。",
    ),
    t(
      "У дополнительных строк сохраните record_id. В CountryImages, DocumentValues и Rates подписи ru, en и zh заполняются только у них.",
      "Retain record_id on additional rows. In CountryImages, DocumentValues and Rates, fill ru, en and zh only for those rows.",
      "保留新增行的 record_id。在 CountryImages、DocumentValues 和 Rates 中，仅为新增行填写 ru、en、zh。",
    ),
    t(
      "Для новых записей выберите нужный раздел и скачайте отдельный шаблон «Добавить новые».",
      "For new entries download the Add new template for the relevant section.",
      "新增记录时，请选择对应分区并下载新增模板。",
    ),
    t(
      "Зелёные заголовки обозначают редактируемые поля. Серые и лист Meta сохраните без изменений.",
      "Edit green columns only. Keep grey columns and Meta intact.",
      "仅修改绿色列，保留灰色列和 Meta 工作表。",
    ),
    t(
      "Измените существующие строки. Пропуск строки сохраняет данные. Формулы и макросы запрещены.",
      "Edit existing rows. Omitting a row preserves it. Do not use formulas or macros.",
      "直接编辑现有行。省略的行仍将保留。请勿使用公式或宏。",
    ),
    t(
      "Файлы JPG, PNG или WebP приложите при загрузке. В колонку изображения впишите имя файла с расширением.",
      "Attach JPG, PNG or WebP images and include their exact filenames with extensions in the image column.",
      "上传时附上 JPG、PNG 或 WebP 图片，在图片列中填写含扩展名的文件名。",
    ),
    t(
      "Дата — ГГГГ-ММ-ДД. Логические поля — true или false. Списки — по одному значению на строку.",
      "Use YYYY-MM-DD for dates and true or false for logical values. Separate list items with line breaks.",
      "日期使用 YYYY-MM-DD，布尔值为 true 或 false。列表每项单独一行。",
    ),
    t(
      "Для переименования партии или министерства служит label. Поле name связывает события семестра.",
      "Rename parties and ministries in label. The name field links semester events.",
      "修改政党或部门名称请编辑 label，name 用于关联学期事件。",
    ),
    t(
      "Данные страны входят в новый семестр. Общие источники распространяются на все группы.",
      "Country records apply to a new semester. Shared sources affect all groups.",
      "国家数据适用于新学期，共享资料会影响所有班级。",
    ),
  ]) {
    const row = guide.addRow([line]);
    guide.mergeCells(row.number, 1, row.number, 5);
    row.height = 23;
  }
  guide.columns.forEach((c, i) => {
    c.width = [24, 55, 12, 68, 26][i];
    c.alignment = { wrapText: true, vertical: "middle" };
  });
  guide.views = [{ state: "frozen", ySplit: 1 }];
  return new Uint8Array(await book.xlsx.writeBuffer());
}
const addSchema = "catalog-add-1";
function exampleFields(name: string, refs: string[][]): Fields {
  const ref = (field: string) => refs.find((r) => r[0] === field)?.[1] ?? "";
  const samples: Record<string, Fields> = {
    Country: {
      ru: "Городской парк открыт круглый год.",
      en: "The city park is open year-round.",
      zh: "城市公园全年开放。",
    },
    CountryImages: {
      ru: "Городской парк",
      en: "City park",
      zh: "城市公园",
      image: "park.jpg",
    },
    Genders: { label: "Не указан" },
    Debates: {
      day: "3",
      politician_uuid: ref("politician_uuid"),
      ru: "Прошу уточнить сроки.",
      en: "Please clarify the timeline.",
      zh: "请明确时间表。",
    },
    Bills: {
      day: "3",
      party_uuid: ref("party_uuid"),
      ru: "О городских парках",
      en: "On city parks",
      zh: "关于城市公园",
    },
    Leaders: {
      name_ru: "Яна Ли",
      name_en: "Yana Li",
      name_zh: "雅娜·李",
      image: "portrait.jpg",
    },
    Experts: {
      ru: "Яна Ли, урбанист",
      en: "Yana Li, urban planner",
      zh: "雅娜·李，城市规划师",
    },
    Comments: { story: "1", kind: "comments", author_id: ref("comments") },
    Covers: { profile_id: ref("profile_id"), image: "cover.webp" },
    Events: {
      event_code: "EV-01",
      day: "1",
      language: "ru",
      company_id: ref("company_id"),
      ministry_name: ref("ministry_name"),
    },
    Coverage: {
      event_id: refs[0]?.[1] ?? "100000000",
      language: refs[0]?.[0] ?? "ru",
      desk: "0",
    },
    Press: { id: ref("id") || "1000000" },
    Effects: {
      story: "1",
      pay_delta: "50",
      profit_delta: "200",
      reason: "Дополнительный заказ",
      reason_en: "Additional order",
      reason_zh: "追加订单",
    },
    Documents: {
      id: "A-09",
      day: "1",
      ru: "Приложение к смете",
      en: "Cost estimate appendix",
      zh: "预算附录",
    },
    DocumentValues: {
      document: ref("document"),
      ru: "Масса, кг",
      en: "Weight, kg",
      zh: "重量，千克",
      value: "125",
    },
    Rates: {
      document: ref("document"),
      ru: "Хранение, KAT/сутки",
      en: "Storage, KAT/day",
      zh: "仓储，KAT/天",
      amount: "145",
    },
  };
  return samples[name] ?? {};
}
export async function addWorkbook(table: Table, refs: string[][], lang = "ru") {
  const t = guideText(lang);
  const { source: s, rows } = table;
  const book = new ExcelJS.Workbook();
  const guide = book.addWorksheet(t("Памятка", "Instructions", "填写说明"));
  style(
    guide.addRow([
      t("Добавить новые · ", "Add new · ", "新增 · ") +
        registryLabel(s.title, lang),
    ]),
    0,
  );
  for (const line of lang === "ru" ? instructions(s) : addTips(s, lang))
    guide.addRow([line]).height = 48;
  guide.getColumn(1).width = 118;
  guide.getColumn(1).alignment = { wrapText: true, vertical: "middle" };
  if (!refs.length && ["Coverage", "Press"].includes(s.name))
    guide.addRow([
      t(
        "Сейчас подходящих записей нет. После добавления исходного материала скачайте шаблон повторно. Номер на листе «Пример» условный.",
        "No eligible records yet. Refresh this template after adding a source. The Example ID is illustrative.",
        "暂无可选记录。添加资料后请重新下载模板。示例中的编号仅供参考。",
      ),
    ]).height = 40;
  const cols = addColumns(s);
  for (const title of [s.name, t("Пример", "Example", "示例")]) {
    const sh = book.addWorksheet(title);
    style(sh.addRow(cols), 0);
    sh.views = [{ state: "frozen", ySplit: 1 }];
    sh.columns.forEach((c, i) => {
      const k = cols[i];
      c.width = numbers.has(k)
        ? 19
        : /body|title|description/.test(k)
          ? 50
          : 38;
      if (!numbers.has(k)) c.numFmt = "@";
      c.alignment = { wrapText: true, vertical: "top" };
    });
    if (title !== s.name) {
      const example =
        s.name === "News"
          ? rows.find((r) => r.kind === "background" && !r.object_id)
          : rows[0];
      const sample = exampleFields(s.name, refs);
      if (example)
        sh.addRow(
          cols.map((k) => {
            if (k in sample) return sample[k];
            if (k === s.picture) return "";
            if (k === "published_at") return example[k]?.slice(0, 10);
            if (s.name === "News" && k === "author_role") return "editorial";
            if (s.name === "News" && k === "author_id") return "";
            if (s.name === "Posts" && k === "kind") return "blog";
            if (s.name === "Companies" && k === "thesis") return "false";
            return example[k] ?? "";
          }),
        ).height = 100;
    }
  }
  if (refs.length) {
    const sh = book.addWorksheet(t("Справочник", "Lookup", "对照表"));
    style(
      sh.addRow([
        t("Поле или тип объекта", "Field or object type", "字段或对象类型"),
        t("Код для копирования", "Code to copy", "复制此编号"),
        t("Название", "Name", "名称"),
      ]),
      3,
    );
    sh.addRows(lookupRows(refs, lang));
    sh.columns.forEach((c, i) => (c.width = [33, 47, 76][i]));
    sh.views = [{ state: "frozen", ySplit: 1 }];
  }
  const meta = book.addWorksheet("Meta");
  style(meta.addRow(banner), 3);
  meta.addRow([addSchema, s.name, signature([table])]);
  return new Uint8Array(await book.xlsx.writeBuffer());
}
export async function parseBook(file: File) {
  if (!/\.xlsx$/i.test(file.name)) fail("Нужна книга Excel в формате .xlsx.");
  try {
    return await checkedBook(await file.arrayBuffer());
  } catch {
    fail(
      "Не удалось прочитать XLSX. Проверьте формат, лимит 10 МиБ и 10 000 строк. Удалите формулы, макросы, внешние ссылки и защиту.",
    );
  }
}
export function edits(
  book: ExcelJS.Workbook,
  scope: string,
  tables: Table[],
  add = false,
  legacyRevision?: string,
) {
  const meta = book.getWorksheet("Meta");
  const singleFromAll =
    !add &&
    scope !== "all" &&
    !tables[0].source.name.startsWith("Old") &&
    meta?.getCell("B2").value === "all";
  if (
    !meta ||
    meta.rowCount !== 2 ||
    [...banner, add ? addSchema : schema, singleFromAll ? "all" : scope].some(
      (v, i) => meta.getRow(i < 3 ? 1 : 2).getCell((i % 3) + 1).value !== v,
    )
  )
    fail(
      add
        ? "Для добавления скачайте шаблон новых записей выбранного раздела."
        : "Неверный шаблон или раздел. Для обновления нужна выгрузка существующих записей.",
    );
  let revision = meta.getCell("C2").value;
  if (singleFromAll && legacyRevision) {
    if (revision !== legacyRevision)
      fail(
        "Исходные данные изменились. Скачайте свежую выгрузку нужного раздела.",
        409,
      );
    revision = signature(tables);
  } else if (singleFromAll) {
    try {
      revision = JSON.parse(String(meta.getCell("D2").value))[scope];
    } catch {
      fail(
        "В старой книге нет версий отдельных листов. Скачайте свежую выгрузку раздела.",
      );
    }
  }
  const current = signature(tables);
  if (revision !== current)
    fail(
      "Исходные данные изменились. Скачайте свежую книгу и перенесите правки.",
      409,
    );
  const allowed = new Set([
    "Meta",
    "Памятка",
    "Instructions",
    "填写说明",
    ...(add
      ? ["Пример", "Справочник", "Example", "示例", "Lookup", "对照表"]
      : []),
    ...(singleFromAll
      ? sources.map((t) => t.name)
      : tables.map((t) => t.source.name)),
  ]);
  for (const sh of book.worksheets)
    if (!allowed.has(sh.name)) fail("Неизвестный лист «" + sh.name + "».");
  const changes: Edit[] = [];
  for (const { source: s, rows } of tables) {
    const sh = book.getWorksheet(s.name);
    if (!sh) fail("Отсутствует лист " + s.name + ".");
    const create = add ? additions({ source: s, rows }, current) : null;
    const cols = add ? addColumns(s) : headers(s),
      top = sh.getRow(1);
    if (
      top.cellCount !== cols.length ||
      cols.some((k, i) => top.getCell(i + 1).value !== k)
    )
      fail(s.name + " · верните исходные заголовки и порядок столбцов.");
    const index = new Map(rows.map((r) => [code(s, r), r]));
    const seen = new Set<string>();
    sh.eachRow((line, number) => {
      if (number === 1) return;
      const where = s.name + " · строка " + number + " · ";
      if (line.cellCount > cols.length) fail(where + "лишние колонки.");
      const row: Fields = {};
      for (const [i, k] of cols.entries()) {
        const v = line.getCell(i + 1).value ?? "";
        if (v instanceof Date && ["published_at", "birthday"].includes(k))
          row[k] = v.toISOString().slice(0, 10);
        else if (["string", "number", "boolean"].includes(typeof v))
          row[k] = String(v).replaceAll("\r\n", "\n");
        else fail(where + k + " · используйте обычный текст или число.");
        if (
          row[k].length > cellLimit ||
          /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(row[k])
        )
          fail(where + k + " · проверьте текст и длину поля.");
      }
      if (!Object.values(row).some(Boolean)) return;
      if (create) {
        changes.push(create(row, number));
        return;
      }
      const id = code(s, row);
      if (seen.has(id)) fail(where + "повтор идентификатора.");
      seen.add(id);
      const previous = index.get(id);
      if (!previous)
        fail(
          where + "неизвестный идентификатор. Обновляйте существующие строки.",
        );
      for (const k of [...s.keys, ...s.locked])
        if (previous[k] !== row[k]) fail(where + k + " · поле защищено.");
      const changed = editable(s).filter((k) => row[k] !== previous[k]);
      if (
        !row.record_id &&
        changed.some((k) => extensions[s.name]?.fields?.split(" ").includes(k))
      )
        fail(where + "эти поля доступны только для дополнительных строк.");
      if (changed.length)
        changes.push({ source: s, previous, row, number, changed });
    });
  }
  if (add && !changes.length)
    fail(
      "Заполните лист " + scope + " со второй строки. Пример не загружается.",
    );
  return changes;
}
