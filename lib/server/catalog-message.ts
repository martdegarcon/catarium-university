// Technical identifiers, filenames and field names in diagnostics stay unchanged.
const phrases: Record<string, [string, string]> = {
  "Нет доступа.": ["Access denied.", "无权访问。"],
  "Каталог временно недоступен.": [
    "The catalogue is temporarily unavailable.",
    "目录暂时无法访问。",
  ],
  "Выберите одну книгу .xlsx.": [
    "Choose one .xlsx workbook.",
    "请选择一个 .xlsx 工作簿。",
  ],
  "Выберите действие.": ["Choose an action.", "请选择操作。"],
  "Выберите один раздел для добавления.": [
    "Choose a single section for new records.",
    "请选择一个分区添加记录。",
  ],
  "Выберите раздел из списка.": [
    "Choose a section from the list.",
    "请从列表中选择分区。",
  ],
  "Выберите XLSX или ZIP.": ["Choose XLSX or ZIP.", "请选择 XLSX 或 ZIP。"],
  "Сначала проверьте изменения.": [
    "Preview your changes first.",
    "请先预览更改。",
  ],
  "Общий размер файлов не должен превышать 10 МиБ.": [
    "Keep the total size under 10 MiB.",
    "文件总大小不得超过 10 MiB。",
  ],
  "Проверьте формат загружаемых файлов.": [
    "Check the uploaded file formats.",
    "请检查上传文件的格式。",
  ],
  "Изменения из другого окна. Скачайте свежую книгу.": [
    "Another session made changes. Download a new workbook.",
    "其他会话已修改数据，请重新下载工作簿。",
  ],
  "Данные изменились. Скачайте свежую книгу.": [
    "Data changed. Download a new workbook.",
    "数据已更新，请重新下载工作簿。",
  ],
  "Изменения не совпадают с предпросмотром. Повторите проверку.": [
    "The data differs from the preview. Preview the changes again.",
    "数据与预览不一致，请重新预览。",
  ],
  "Сохраните исходные данные отчёта АВЕНТЫ.": [
    "Keep the original AVENTA report data.",
    "请保留 AVENTA 报告的原始数据。",
  ],
  "Заполните значение.": ["Enter a value.", "请填写此项。"],
  "Нужно true или false.": ["Enter true or false.", "请输入 true 或 false。"],
  "Скопируйте UUID из соответствующего листа.": [
    "Copy the UUID from the corresponding sheet.",
    "请从相应工作表复制 UUID。",
  ],
  "Проверьте целое число.": ["Enter an integer.", "请输入整数。"],
  "Проверьте число. Допустимо знаков после запятой — ": [
    "Maximum number of decimal places — ",
    "小数位数上限为 ",
  ],
  "Допустимо от 1 до 180.": [
    "Enter a value from 1 to 180.",
    "请输入 1 到 180 之间的值。",
  ],
  "Порядковый номер начинается с 1.": [
    "Sequence numbers start at 1.",
    "序号从 1 开始。",
  ],
  "Проверьте дату в формате ГГГГ-ММ-ДД.": [
    "Use YYYY-MM-DD for the date.",
    "日期格式应为 YYYY-MM-DD。",
  ],
  "Укажите contract, full-time или hybrid.": [
    "Enter contract, full-time or hybrid.",
    "请输入 contract、full-time 或 hybrid。",
  ],
  "Поле связано с расписанием сюжета.": [
    "This field is linked to the story schedule.",
    "此字段与剧情时间表关联。",
  ],
  "Сохраните переменные документа в фигурных скобках.": [
    "Keep the document variables in braces.",
    "请保留文档中花括号内的变量。",
  ],
  "Требуется целое неотрицательное число.": [
    "Enter a non-negative integer.",
    "请输入非负整数。",
  ],
  "Проверьте диапазон. Минимум для этого поля — ": [
    "Minimum value for this field — ",
    "此字段的最小值为 ",
  ],
  "Проверьте границы зарплаты.": [
    "Check the salary range.",
    "请检查薪资范围。",
  ],
  "Окончание раньше открытия.": [
    "The closing date precedes the opening date.",
    "结束日期早于开始日期。",
  ],
  "Укажите пары «объём и единица», «другая компания и вид связи».": [
    "Enter quantity with unit and partner company with relationship type.",
    "数量和单位、合作企业和关系类型必须成对填写。",
  ],
  "проверьте значения, связи и уникальность.": [
    "check values, references and duplicates.",
    "请检查数值、关联和重复项。",
  ],
  "У каждой партии с выступлениями должен остаться действующий участник.": [
    "Every party with published statements needs an active member.",
    "每个已发表声明的政党必须保留在任成员。",
  ],
  "Состав страны нарушает правила варианта или смены правительства. Проверьте министров, должности и состав ведомств.":
    [
      "The roster conflicts with variant or government rotation rules. Check ministers, positions and departments.",
      "名单不符合版本或政府轮换规则，请检查部长、职位及部门成员。",
    ],
  "выберите партию из справочника.": [
    "select a party from the lookup sheet.",
    "请从对照表选择政党。",
  ],
  "новость уже в архиве.": [
    "the article is already archived.",
    "此新闻已归档。",
  ],
  "результат выходит за допустимые границы зарплаты, прибыли или баланса.": [
    "salary, profit or balance is out of range.",
    "薪资、利润或余额超出范围。",
  ],
  "превышена допустимая сумма изменений.": [
    "the total change exceeds the limit.",
    "变动总额超出限制。",
  ],
  "Нужна книга Excel в формате .xlsx.": [
    "Use an Excel workbook in .xlsx format.",
    "请使用 .xlsx 格式的 Excel 工作簿。",
  ],
  "Не удалось прочитать XLSX. Проверьте формат, лимит 10 МиБ и 10 000 строк. Удалите формулы, макросы, внешние ссылки и защиту.":
    [
      "Cannot read the XLSX. Check the format, 10 MiB limit and 10,000-row limit. Remove formulas, macros, external links and protection.",
      "无法读取 XLSX。请检查格式，文件不得超过 10 MiB、10,000 行。请移除公式、宏、外部链接和保护。",
    ],
  "Для добавления скачайте шаблон новых записей выбранного раздела.": [
    "Download a new-record template for the selected section.",
    "请下载所选分区的新增记录模板。",
  ],
  "Неверный шаблон или раздел. Для обновления нужна выгрузка существующих записей.":
    [
      "Wrong template or section. Download the existing records for updates.",
      "模板或分区有误。更新时请下载现有记录。",
    ],
  "Исходные данные изменились. Скачайте свежую выгрузку нужного раздела.": [
    "Source data changed. Download this section again.",
    "源数据已更新，请重新下载此分区。",
  ],
  "В старой книге нет версий отдельных листов. Скачайте свежую выгрузку раздела.":
    [
      "This workbook lacks individual sheet versions. Download this section again.",
      "旧工作簿缺少各工作表的版本，请重新下载此分区。",
    ],
  "Исходные данные изменились. Скачайте свежую книгу и перенесите правки.": [
    "Source data changed. Transfer your edits into a fresh workbook.",
    "源数据已更新，请将修改移到新下载的工作簿。",
  ],
  "Неизвестный лист «": ["Unknown sheet «", "未知工作表 «"],
  "Отсутствует лист ": ["Missing sheet ", "缺少工作表 "],
  "верните исходные заголовки и порядок столбцов.": [
    "restore the original headers and column order.",
    "请恢复原始表头和列顺序。",
  ],
  "лишние колонки.": ["unexpected extra columns.", "存在多余列。"],
  "используйте обычный текст или число.": [
    "enter plain text or a number.",
    "请输入纯文本或数字。",
  ],
  "проверьте текст и длину поля.": [
    "check the text and field length.",
    "请检查文本和字段长度。",
  ],
  "повтор идентификатора.": ["duplicate identifier.", "标识符重复。"],
  "неизвестный идентификатор. Обновляйте существующие строки.": [
    "unknown ID. Update existing rows only.",
    "标识符未知。请仅更新已有行。",
  ],
  "поле защищено.": ["this field is protected.", "此字段受保护。"],
  "эти поля доступны только для дополнительных строк.": [
    "these fields are for additional rows only.",
    "这些字段仅适用于新增行。",
  ],
  "Заполните лист ": ["Enter data on sheet ", "请填写工作表 "],
  " со второй строки. Пример не загружается.": [
    " starting on row 2. Example rows are ignored.",
    "，从第 2 行开始。示例行不会导入。",
  ],
  "В этом разделе можно только обновлять существующие строки.": [
    "Only existing rows can be updated in this section.",
    "此分区仅可更新已有行。",
  ],
  "Для дополнительной новости укажите background в kind.": [
    "Set kind to background for additional news.",
    "新增新闻时请将 kind 设为 background。",
  ],
  "Язык — ru, en или zh.": [
    "Use ru, en or zh for the language.",
    "语言应为 ru、en 或 zh。",
  ],
  "Запись уже есть или повторена в файле. Проверьте поля ": [
    "Duplicate record in the database or file. Check fields ",
    "数据库或文件中有重复记录，请检查字段 ",
  ],
  "Можно приложить до 50 изображений.": [
    "Attach up to 50 images.",
    "最多可附加 50 张图片。",
  ],
  "Используйте JPG, PNG или WebP до 5 МиБ на фото.": [
    "Use JPG, PNG or WebP, up to 5 MiB per image.",
    "仅限 JPG、PNG 或 WebP，每张不超过 5 MiB。",
  ],
  "Одинаковые имена изображений — ": [
    "Duplicate image filename — ",
    "图片文件名重复 — ",
  ],
  "Не удалось прочитать ": ["Cannot read ", "无法读取 "],
  ". Нужна статичная картинка JPG, PNG или WebP до 24 Мп.": [
    ". Use a still JPG, PNG or WebP image up to 24 MP.",
    "。请使用不超过 2400 万像素的静态 JPG、PNG 或 WebP 图片。",
  ],
  "приложите файл «": ["attach file «", "请附加文件 «"],
  "» или укажите существующий путь из книги.": [
    "» or use an existing path from the workbook.",
    "» 或填写工作簿中已有的路径。",
  ],
  "В книге нет ссылки на файл «": [
    "The workbook does not reference «",
    "工作簿未引用文件 «",
  ],
  "». Впишите имя в колонку изображения.": [
    "». Enter its name in the image column.",
    "»。请将文件名填入图片列。",
  ],
  "Раздел содержит фиксированные поля. Выберите обновление.": [
    "This section has fixed fields. Choose update.",
    "该分区的字段固定，请选择更新。",
  ],
  "Добавьте архивные статьи через последнюю часть архива.": [
    "Use the last archive section to add articles.",
    "请在归档的最后一个分区新增文章。",
  ],
  "Для этого раздела нужна миграция 033_catalog_extensions.": [
    "Ask your administrator to install the catalogue extensions.",
    "请联系管理员安装目录扩展。",
  ],
  "Для добавления требуется миграция 032_catalog_add.": [
    "Ask your administrator to enable new catalogue records.",
    "请联系管理员启用新增目录记录功能。",
  ],
  "строка ": ["row ", "行 "],
  "группа строк от ": ["rows starting at ", "起始行 "],
};
const keys = Object.keys(phrases);

export function catalogMessage(error: string, lang: "ru" | "en" | "zh") {
  if (lang === "ru") return error;
  const translate = (key: string) => phrases[key][lang === "zh" ? 1 : 0];
  return error
    .split(" · ")
    .map((part) => {
      if (Object.hasOwn(phrases, part)) return translate(part);
      const prefix = keys.find((key) => part.startsWith(key));
      if (!prefix) return part;
      const rest = part.slice(prefix.length);
      const suffix = keys.find((key) => rest.endsWith(key));
      return (
        translate(prefix) +
        (suffix ? rest.slice(0, -suffix.length) + translate(suffix) : rest)
      );
    })
    .join(" · ");
}
