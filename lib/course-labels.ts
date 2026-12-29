// For standard UI labels and server validation messages only. Database
// column names, teacher text and submitted values remain unchanged.
const labels: Record<string, [string, string]> = {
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
