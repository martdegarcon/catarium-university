import { useState } from "react";
import type { Section } from "@/lib/course-exchange";

type Translate = (ru: string, en: string, zh: string) => string;

const labels: Record<string, [string, string, string]> = {
  id: ["Код записи", "Record ID", "记录编号"],
  company_id: ["Код работодателя", "Employer ID", "雇主编号"],
  title: ["Заголовок", "Title", "标题"],
  body: ["Текст публикации", "Publication text", "发布内容"],
  day: ["Учебный день", "Course day", "教学日"],
  first_day: ["Первый день", "First day", "起始日"],
  last_day: ["Последний день", "Last day", "截止日"],
  name: ["Работодатель", "Employer", "雇主"],
  employee_count: ["Число сотрудников", "Headcount", "员工人数"],
  average_salary: ["Средняя зарплата", "Average pay", "平均工资"],
  authorized_capital: ["Уставный капитал", "Share capital", "注册资本"],
  net_profit: ["Чистая прибыль", "Net profit", "净利润"],
  balance: ["Баланс", "Balance", "余额"],
  currency: ["Валюта", "Currency", "货币"],
  employment: ["Тип занятости", "Employment type", "雇佣类型"],
  salary_min: ["Зарплата от", "Minimum pay", "最低工资"],
  salary_max: ["Зарплата до", "Maximum pay", "最高工资"],
  description: ["Описание вакансии", "Job description", "职位说明"],
  location: ["Место работы", "Location", "工作地点"],
  requirements: ["Требования", "Requirements", "职位要求"],
  kind: ["Тип публикации", "Publication type", "发布类型"],
  author_id: ["Код автора", "Author ID", "作者编号"],
  author_role: ["Роль автора", "Author role", "作者角色"],
  object_type: ["О ком или о чём публикация", "Subject type", "对象类型"],
  object_id: ["Код объекта", "Subject ID", "对象编号"],
  fact_ids: ["Коды фактов", "Fact IDs", "事实编号"],
  period_start: ["Начало месяца", "Month start", "月初日期"],
  product: ["Продукция", "Product", "产品"],
  volume: ["Объём выпуска", "Output", "产量"],
  unit: ["Единица измерения", "Unit", "单位"],
  funding: ["Финансирование", "Funding", "资金"],
  partner_id: ["Код контрагента", "Partner ID", "合作方编号"],
  relation: ["Связь с контрагентом", "Partner relationship", "合作关系"],
  resource: ["Ресурс", "Resource", "资源"],
  prompt: ["Условие задания", "Instructions", "题目"],
  submission_mode: ["Формат сдачи", "Submission format", "提交方式"],
  task_id: ["Код задания", "Task ID", "作业编号"],
  operation: ["Способ расчёта", "Operation", "运算"],
  source: ["Таблица", "Source table", "数据表"],
  field: ["Поле для расчёта", "Field", "计算字段"],
  group_by: ["Группировка", "Grouping", "分组"],
  filter_id: ["Код для отбора", "Filter ID", "筛选编号"],
  statement: ["Что проверить", "What to check", "核查内容"],
  explanation: ["Пояснение", "Explanation", "说明"],
  source_type: ["Вид источника", "Source type", "来源类型"],
  source_id: ["Код источника", "Source ID", "来源编号"],
};
export function fieldLabel(key: string, t: Translate) {
  const label = labels[key.replace(/_(ru|en|zh)$/, "")];
  return label ? t(...label) : key;
}

function description(section: Section, politicians: number, t: Translate) {
  switch (section) {
    case "References":
      return t(
        `Справочник группы доступен целиком и только для чтения. Политиков в нём — ${politicians}. В столбце type выберите politician. В id указан код для публикаций, в label_ru — имя.`,
        `The full group reference list is read-only. It contains ${politicians} politicians. Filter type by politician. Use id in publications and label_en to find the name.`,
        `班级参考表完整导出且为只读，共有 ${politicians} 位政治人物。将 type 筛选为 politician，id 是发布时使用的编号，label_zh 是姓名。`,
      );
    case "Companies":
      return t(
        "В файл входят все работодатели. У каждой компании один набор базовых показателей на семестр. Можно менять численность, зарплату, капитал, прибыль и баланс. День начала действия правок вы выберете при публикации.",
        "All employers are included. Each company has one set of base figures for the semester. Edit headcount, pay, capital, profit and balance. Choose the effective day when publishing.",
        "文件包含全部雇主。每家公司每学期有一组基础指标，可修改员工人数、工资、资本、利润和余额。发布时选择生效日期。",
      );
    case "materials":
      return t(
        "Для правки одной записи нажмите название нужного листа ниже. Для массовой правки скачайте XLSX. В него войдут публикации и вакансии за выбранные дни, производство за затронутые месяцы, все компании и справочник.",
        "The workbook includes publications on the selected days, jobs open during that period and production for the months covered. Companies and references are always included in full.",
        "工作簿包含所选日期的发布内容、期间有效的职位及涉及月份的生产数据。企业和参考表始终完整导出。",
      );
    case "Production":
      return t(
        "Здесь можно добавить продукцию или изменить объём выпуска, финансирование и партнёра. Выберите хотя бы один день нужного месяца. В period_start укажите первое число месяца.",
        "Production is monthly. Selecting even one day includes the entire month.",
        "生产数据按月统计。只要选中某月的一天，就会导出该月的全部数据。",
      );
    case "Jobs":
      return t(
        "Здесь можно добавить вакансию или изменить должность, зарплату и требования. В выборку войдут вакансии, открытые хотя бы один день. Для новой вакансии возьмите код работодателя из справочника (type = company).",
        "Includes jobs open for at least one day in the selected range.",
        "导出在所选期间内至少开放一天的职位。",
      );
    case "Tasks":
      return t(
        "Здесь хранятся условия, формат сдачи и учебные дни заданий. Достаточно одного общего дня с диапазоном. Чтобы назначить работу группе и установить крайний срок, откройте «Материалы курса → Выдать задание».",
        "Task instructions, submission formats and course periods. Includes any task overlapping the range. Use Course materials → Assign work for a deadline and recipients.",
        "包含所选期间内的作业要求、提交方式和教学日。要指定班级和截止日期，请点击上方的布置作业。",
      );
    case "templates":
      return t(
        "Книга для подготовки условий (Tasks), расчётов (Metrics) и источников проверки (Facts). Задания отбираются по пересечению учебных дней, расчёты и источники — по дню строки. Импорт сохраняет версию. Чтобы выдать работу студентам, откройте «Выдать задание».",
        "Tasks are included if available on any selected day. Metrics and facts use the day in each row.",
        "导出在所选期间内至少开放一天的作业。指标和事实按每行的日期筛选。",
      );
    case "Metrics":
      return t(
        "Здесь задают, какие значения считать для задания и как их группировать. Связь с заданием хранится в task_id, день расчёта — в day. Эти правила доступны преподавателю.",
        "Choose calculations and groupings for a task. task_id identifies the task, day selects its data. Teacher access only.",
        "设置作业的计算和分组方式。task_id 对应作业，day 指定数据日期。仅教师可见。",
      );
    case "Facts":
      return t(
        "Здесь преподаватель указывает, что проверить в работе и где найти подтверждение. Укажите задание в task_id, источник в source_id и учебный день в day. Студент эти записи не видит.",
        "Includes rows whose day falls within the selected range.",
        "导出 day 在所选范围内的行。",
      );
    case "Posts":
      return t(
        "Исправьте текст записи или добавьте запись в блог, VK или Telegram. Для новой строки выберите площадку в kind и укажите день выхода. Диапазон включает обе границы.",
        "Edit posts or add a blog, VK or Telegram post. Select the platform in kind and specify the publication day. Both bounds are included.",
        "编辑或添加博客、VK 或 Telegram 帖子。在 kind 选择平台并指定发布日期，包含首尾日期。",
      );
    default:
      return t(
        "Выберите выпуск по дню публикации, включая первый и последний день. Можно исправить заголовок и текст на трёх языках. Сохраните дату, автора и связь с сюжетом.",
        "Filter by publication day, including both the first and last days.",
        "按发布日期筛选，包含起始日和截止日。",
      );
  }
}

export function SectionHelp({
  section,
  politicians,
  t,
}: {
  section: Section;
  politicians: number;
  t: Translate;
}) {
  return (
    <p className="text-sm text-muted-foreground">
      {description(section, politicians, t)}
    </p>
  );
}

export function PoliticiansGuide({
  t,
  people,
}: {
  t: Translate;
  people: { id: string; name: string }[];
}) {
  const [query, search] = useState("");
  const term = query.trim().toLowerCase();
  const matches = term
    ? people.filter(
        (p) => p.name.toLowerCase().includes(term) || p.id.includes(term),
      )
    : [];
  return (
    <section
      id="politicians"
      className="scroll-mt-20 space-y-3 rounded-2xl border bg-card p-5 text-sm"
    >
      <label className="block font-medium">
        {t(
          "Найти политика в списке группы",
          "Find a politician in this group",
          "在班级名单中查找政治人物",
        )}
        <input
          type="search"
          className="mt-2 block w-full rounded-md bg-background border px-3 py-2 font-normal"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder={t(
            "Введите часть имени или код",
            "Enter part of a name or ID",
            "输入部分姓名或编号",
          )}
        />
      </label>
      {term &&
        (matches.length ? (
          <ul className="max-h-48 overflow-y-auto">
            {matches.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap justify-between gap-2 border-b py-2"
              >
                <span>{p.name}</span>
                <code className="select-all break-all">{p.id}</code>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            {t(
              "В списке этого семестра совпадений нет.",
              "No match in this semester’s list.",
              "本学期名单中没有匹配结果。",
            )}
          </p>
        ))}
      <h2 className="text-base font-semibold">
        {t(
          "Как обновить список политиков",
          "How to update politicians",
          "如何更新政治人物名单",
        )}
      </h2>
      <p>
        {t(
          "Преподаватель может найти человека и скопировать код. Для правки нужна учётная запись администратора. Откройте «Администрирование → Обмен данными → Политики, семья, служба и имущество» (Politicians).",
          "Sign in as an administrator. Open Administration → Data exchange and select Politicians (Политики, семья, служба и имущество).",
          "以管理员身份登录，打开“管理 → 数据交换”，选择 Politicians（Политики, семья, служба и имущество）。",
        )}
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        <li className="rounded-xl border p-3">
          <strong className="block mb-1">
            {t("Исправить анкету", "Edit a profile", "修改资料")}
          </strong>
          {t(
            "Для правки выберите «Обновить существующие» → «Скачать XLSX». На листе Politicians найдите uuid, равный id из справочника. Измените нужные поля, например name. Сохраните uuid и source_row.",
            "Choose Update existing → Download XLSX. On the Politicians sheet, match uuid to the reference id. Edit fields such as name. Keep uuid and source_row unchanged.",
            "选择“更新现有记录 → 下载 XLSX”。在 Politicians 中找到 uuid 与参考表 id 相同的行，修改 name 等字段，保留 uuid 和 source_row。",
          )}
        </li>
        <li className="rounded-xl border p-3">
          <strong className="block mb-1">
            {t("Добавить политика", "Add a politician", "添加政治人物")}
          </strong>
          {t(
            "Выберите «Добавить новые» → «Скачать шаблон XLSX». Заполните Politicians со второй строки по образцу на листе «Пример». Коды пола и провинции есть на листе «Справочник». Новый код политика присвоит система.",
            "To add a person, select Add new → Download XLSX template. Fill in Politicians from row 2. The system assigns the new ID.",
            "如需新增，选择“新增记录 → 下载 XLSX 模板”，从第 2 行填写 Politicians。系统会分配新编号。",
          )}
        </li>
      </ul>
      <p>
        <strong>{t("Удаление.", "Removal.", "删除。")}</strong>{" "}
        {t(
          "Удалить анкету через импорт нельзя. Если убрать строку из XLSX, запись в базе сохранится. Если вы нашли дубликат, передайте администратору оба кода для проверки связей.",
          "Import cannot delete a profile. Omitting a row keeps the record. Send both IDs to an administrator to review duplicate records.",
          "导入无法删除资料。省略行将保留记录。若有重复，请将两个编号交给管理员核查。",
        )}
      </p>
      <p>
        {t(
          "Загрузите эту книгу в том же разделе, нажмите «Проверить изменения», сверьте строки и нажмите «Применить изменения» или «Добавить записи».",
          "Upload the workbook in the same section, click Check changes, review the rows and choose Apply changes or Add records.",
          "在同一栏目上传工作簿，点击“检查更改”，核对行后选择“应用更改”或“添加记录”。",
        )}
      </p>
      <p className="rounded-lg bg-muted p-3">
        {t(
          "После публикации обновятся данные и ответы для проверки всех ещё не сданных работ. Сданные работы сохранят прежние данные и оценки.",
          "Publishing updates the data and answer keys for work each student has yet to submit. Submitted work keeps its previous data and grade.",
          "发布后，尚未提交的作业将更新数据和参考答案。已提交作业保留原有数据和成绩。",
        )}
      </p>
    </section>
  );
}
