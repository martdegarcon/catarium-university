// For standard UI labels and server validation messages only. Database
// column names, teacher text and submitted values remain unchanged.
const labels: Record<string, [string, string]> = {
  "Войдите в систему": ["Sign in to continue.", "请登录后继续。"],
  "Войдите снова": ["Sign in again.", "请重新登录。"],
  "Неверный формат": ["Invalid format.", "格式错误。"],
  "Доступ только для преподавателя": [
    "Only instructors have access.",
    "仅教师可访问。",
  ],
  "Нет доступа к варианту": [
    "You do not have access to this variant.",
    "您无权访问此版本。",
  ],
  "Выберите следующий день в пределах семестра": [
    "Select a later date within the semester.",
    "请在本学期内选择更晚的日期。",
  ],
  "День изменён или группа недоступна": [
    "The date changed or the group is unavailable.",
    "日期已更改或小组不可用。",
  ],
  "День уже изменён или группа недоступна. Обновите страницу.": [
    "The date changed or the group is unavailable. Refresh the page.",
    "日期已更改或小组不可用。请刷新页面。",
  ],
  "Недоступное действие": ["This action is unavailable.", "此操作不可用。"],
  "Не удалось сохранить данные. Попробуйте ещё раз.": [
    "Could not save the changes. Try again.",
    "无法保存更改，请重试。",
  ],
  "Проверьте название группы": ["Check the group name.", "请检查小组名称。"],
  "Такая группа уже есть в этом семестре": [
    "A group with this name already exists this semester.",
    "本学期已存在同名小组。",
  ],
  "Проверьте ссылку группы": [
    "Check the group invitation link.",
    "请检查小组邀请链接。",
  ],
  "Ссылка группы недействительна или семестр завершён": [
    "The invitation is invalid or the semester has ended.",
    "邀请链接无效或学期已结束。",
  ],
  "На этот семестр у вас уже есть группа и вариант": [
    "You already have a group and a variant for this semester.",
    "您在本学期已有小组和个人版本。",
  ],
  "Только для участников курса": [
    "Only course participants have access.",
    "仅课程参与者可访问。",
  ],
  "Введите числа во все поля. Для дробных значений допустимы две цифры после запятой.":
    [
      "Enter a number in every field. Use up to two decimal places.",
      "请在每个字段中输入数字，最多保留两位小数。",
    ],
  "Версия шаблона недоступна": [
    "This template version is unavailable.",
    "此模板版本不可用。",
  ],
  "Вложения доступны только для сдачи работы": [
    "You can attach files when you submit your work.",
    "仅在提交作业时可添加附件。",
  ],
  "Задание ещё не открыто.": [
    "This assignment is not open yet.",
    "此作业尚未开放。",
  ],
  "Используйте только таблицы исследования из этой работы": [
    "Use only the research tables for this assignment.",
    "请仅使用本次作业的研究表格。",
  ],
  "Материалы обновились. Сохраните черновик и откройте свежие данные задания перед сдачей.":
    [
      "The materials have changed. Save your draft and open the updated assignment data before submitting.",
      "材料已更新。请保存草稿并在提交前打开最新的作业数据。",
    ],
  "Не удалось обработать работу": [
    "Could not process the assignment.",
    "无法处理作业。",
  ],
  "Не удалось сохранить файл. Повторите попытку.": [
    "Could not save the file. Try again.",
    "无法保存文件，请重试。",
  ],
  "Нет доступа к этой работе": [
    "You do not have access to this assignment.",
    "您无权访问此作业。",
  ],
  "Нужен JSON или форма с файлами": [
    "Send JSON or a form with attachments.",
    "请发送 JSON 或带有附件的表单。",
  ],
  "Одна и та же строка указана дважды": [
    "The same row was selected twice.",
    "同一行被选了两次。",
  ],
  "Опишите метод расчёта и выводы": [
    "Describe your calculation method and conclusions.",
    "请说明计算方法和结论。",
  ],
  "Прикрепите один PDF и проверьте поля формы.": [
    "Attach one PDF and check the form fields.",
    "请附上一个 PDF 文件并检查表单内容。",
  ],
  "Проверьте заполнение полей": [
    "Check the fields you filled in.",
    "请检查填写的内容。",
  ],
  "Работа не найдена": ["Assignment not found.", "未找到作业。"],
  "Работа уже изменилась. Обновите страницу.": [
    "The assignment has changed. Refresh the page.",
    "作业已更改，请刷新页面。",
  ],
  "Укажите, что нужно доработать": [
    "Explain what needs to be revised.",
    "请说明需要修改的内容。",
  ],
  Политики: ["Politicians", "政治人物"],
  Партии: ["Parties", "政党"],
  Министерства: ["Ministries", "政府部门"],
  "Итоги проектов": ["Project outcomes", "项目结果"],
  "Реакции партий": ["Party responses", "政党回应"],
  Компании: ["Companies", "公司"],
  Вакансии: ["Vacancies", "职位"],
  "Новости · события": ["News events", "新闻事件"],
  "Тексты новостей": ["Article text", "新闻正文"],
  "Новости рынка труда": ["Labor market news", "劳动力市场新闻"],
  "Политики, новости и вакансии": [
    "Politicians, news and jobs",
    "政治人物、新闻与职位",
  ],
  "Карьерные периоды": ["Career stages", "职业阶段"],
  "Выступления политиков": ["Politicians’ statements", "政治人物发言"],
  "Встречи и переписка": ["Meetings and correspondence", "会议与通信"],
  "Пары политиков": ["Pairs of politicians", "政治人物配对"],
  "Назначения и отставки": ["Appointments and resignations", "任命与辞职"],
  "Политики × партии": ["Politicians × parties", "政治人物 × 政党"],
  "Политики × министерства": [
    "Politicians × ministries",
    "政治人物 × 政府部门",
  ],
  Количество: ["Count", "计数"],
  "Число разных значений": ["Distinct values", "不同值数量"],
  Сумма: ["Sum", "总和"],
  Среднее: ["Mean", "平均值"],
  "Доля, %": ["Share, %", "占比，%"],
  Место: ["Rank", "名次"],
  Лидеры: ["Leaders", "领先者"],
  Медиана: ["Median", "中位数"],
  Минимум: ["Minimum", "最小值"],
  Максимум: ["Maximum", "最大值"],
  "содержит текст": ["contains text", "包含文本"],
  "нет данных": ["missing", "无数据"],
  "есть данные": ["not missing", "有数据"],
  Разность: ["Difference", "差值"],
  Отношение: ["Ratio", "比值"],
  "Отношение, %": ["Ratio, %", "比值，%"],
  "Повтор шага": ["Duplicate step", "步骤重复"],
  "Выберите дату выдачи в пределах курса": [
    "Choose a release date within the course.",
    "请选择课程期间的布置日期。",
  ],
  "Задание недоступно": ["Assignment unavailable", "作业不可用"],
  "Выберите срок сдачи": ["Choose a due date.", "请选择截止日期。"],
  "Срок сдачи должен быть в пределах семестра": [
    "The due date must fall within the semester.",
    "截止日期须在学期内。",
  ],
  "Срок сдачи не может быть раньше выдачи": [
    "The due date cannot precede the release date.",
    "截止日期不能早于布置日期。",
  ],
  "Выберите работу выше по списку или откройте задание всей группе в дату выдачи":
    [
      "Select an earlier assignment or release to the entire group on the release date.",
      "请选择前面的作业，或在布置日向全组开放。",
    ],
  "Работа, которую нужно выдать первой, запланирована на более позднюю дату": [
    "The prerequisite is scheduled for a later date.",
    "前置作业的布置日期较晚。",
  ],
  "Срок сдачи предыдущей работы должен быть не позже срока этой работы": [
    "The previous assignment must be due by this deadline.",
    "前一份作业的截止日期不能晚于此作业。",
  ],
  "Этот шаблон на эту дату уже назначен": [
    "This template has already been assigned for this date.",
    "此模板已在该日期布置。",
  ],
  "Срок прошёл. Укажите новую дату": [
    "The deadline has passed. Choose a new date.",
    "截止日期已过，请选择新日期。",
  ],
  "Выдача откроется после подключения сохранённых данных вариантов.": [
    "Release requires saved data for student variants.",
    "保存各版本的数据后才能布置。",
  ],
  "Нужна группа с кадровыми изменениями": [
    "Choose a group with personnel changes enabled.",
    "请选择已启用人事变动的小组。",
  ],
  "Сначала завершите черновик": ["Finish the draft first.", "请先完成草稿。"],
  "Архив этого раздела недоступен": [
    "Archive unavailable for this section.",
    "该部分的档案不可用。",
  ],
  "Группа недоступна": ["Group unavailable", "小组不可用"],
  "Проверьте сроки, дни, оценки и поля заданий": [
    "Check release dates, deadlines, grades and assignment fields.",
    "请检查布置日期、截止日期、成绩和作业字段。",
  ],
  "Учебный день изменился. Обновите план перед продолжением": [
    "The course date changed. Refresh the plan to continue.",
    "课程日期已改变，请刷新教学计划。",
  ],
  "План изменился. Обновите страницу": [
    "The plan has changed. Refresh the page.",
    "计划已变更，请刷新页面。",
  ],
  "Приостановите план перед изменением": [
    "Pause the plan before editing.",
    "请先暂停计划再修改。",
  ],
  "Нет списка шагов": ["Steps are missing.", "缺少步骤。"],
  "Нельзя удалить опубликованный или пропущенный шаг": [
    "You cannot remove a released or skipped step.",
    "不能删除已布置或已跳过的步骤。",
  ],
  "План не активен": ["Plan inactive", "计划未启用"],
  "Автовыдача приостановлена": ["Automatic release paused", "已暂停自动布置"],
  "Шаг недоступен": ["Step unavailable", "步骤不可用"],
  "Сначала снимите зависимости от этого шага": [
    "Remove dependencies on this step first.",
    "请先移除此步骤的依赖关系。",
  ],
  "Статус плана изменился": ["Plan status changed", "计划状态已变更"],
  "Добавьте задание": ["Add an assignment", "添加作业"],
  "План активирован": ["Plan activated", "计划已启用"],
  "Автовыдача возобновлена": ["Automatic release resumed", "已恢复自动布置"],
  "Повторная проверка расписания": ["Schedule rechecked", "已重新检查日程"],
  "Выберите ожидающее задание активированного плана": [
    "Choose a pending assignment from an active plan.",
    "请选择已启用计划中的待布置作业。",
  ],
  "Не удалось загрузить или изменить план": [
    "Could not load or update the plan.",
    "无法加载或更改计划。",
  ],
  "Данные ещё не открыты": [
    "The data has not been released yet.",
    "数据尚未开放。",
  ],
  "Сначала выдайте предыдущее задание": [
    "Release the previous assignment first.",
    "请先布置上一份作业。",
  ],
  "План сохранён": ["Plan saved", "计划已保存"],
  "Не удалось загрузить группы": ["Could not load groups", "无法加载小组"],
  "Не удалось загрузить задания": [
    "Could not load assignments",
    "无法加载作业",
  ],
  "Нет доступа": ["Access denied", "无权访问"],
  "Только для преподавателей": ["Instructors only", "仅教师可用"],
  "Настройки изменились. Обновите панель.": [
    "Settings changed. Refresh this panel.",
    "设置已变更，请刷新面板。",
  ],
  "Сохранён план · шагов": ["Plan saved · steps", "已保存计划 · 步骤数"],
  Пропущено: ["Skipped", "已跳过"],
  "Выдано вручную": ["Released manually", "手动布置"],
  "Выдано автоматически": ["Released automatically", "自动布置"],
};

export function courseLabel(value: string, locale: string) {
  if (locale !== "en" && locale !== "zh") return value;
  const i = locale === "en" ? 0 : 1;
  if (Object.hasOwn(labels, value)) return labels[value][i];
  const pause = value.match(
    /^Установлена остановка после дня (\d+)\. Снимите её в управлении событиями\.$/,
  );
  if (pause)
    return i === 0
      ? "The calendar pauses after day " +
          pause[1] +
          ". Remove the pause in event management."
      : "日历将在第 " + pause[1] + " 天后暂停。请在事件管理中取消暂停。";
  const steps = value.match(/^Сохранён план · шагов (\d+)$/);
  if (steps) return labels["Сохранён план · шагов"][i] + " " + steps[1];
  const issue = value.match(
    /^(Выдано автоматически|Выдано вручную|Пропущено) · (.*)$/,
  );
  if (issue)
    return (
      labels[issue[1]][i] +
      " · " +
      issue[2].replace(" · до ", i === 0 ? " · due " : " · 截止 ")
    );
  return value;
}
