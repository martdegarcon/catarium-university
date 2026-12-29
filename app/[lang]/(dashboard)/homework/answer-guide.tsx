import { registryLabel } from "@/lib/registry-label";
import { useUiText } from "@/hooks/use-ui-text";
import { useDictionary } from "@/hooks/use-dictionary";
import type { CatalogSpec } from "@/lib/homework-catalog";
import type { ReviewData } from "./review-sources";

export function TaskGuide({ spec }: { spec: CatalogSpec }) {
  const ui = useUiText();

  const reports: Record<string, string[]> = {
    "country-01": [
      ui(
        "На 27 декабря отберите действующих сотрудников Министерства энергетики. Найдите самый частый отечественный вуз. Считайте человека один раз на вуз и укажите всех лидеров при равенстве.",
        "For 27 December, select current Ministry of Energy staff and identify the most common domestic university. Count each person once per university and list all ties.",
        "选取截至 12 月 27 日的能源部在职人员，找出出现最多的国内高校。每所高校每人仅计一次，列出所有并列第一者。",
      ),
      ui(
        "Для каждого вуза-лидера сравните долю учившихся в нём среди сотрудников и среди остальных политиков. Для обеих долей укажите числитель и знаменатель.",
        "For each leading university, compare the proportion of alumni among staff and other politicians. Show both numerators and denominators.",
        "对每所领先高校，比较员工和其他政治人物中校友的比例，写明两组的分子与分母。",
      ),
      ui(
        "Определите место и долю «АВЕНТЫ» в финансировании производства за месяц. Уточните роль контрагента. Объясните, позволяют ли источники связать финансирование с образованием сотрудников.",
        "Find Aventa’s rank and share of monthly production funding. Identify the partner’s role and assess whether the sources link funding to staff education.",
        "确定 Aventa 当月生产资金的排名和占比，说明合作方的角色，并评估资料能否证明资金与员工学历有关。",
      ),
    ],
    "media-01": [
      ui(
        "Откройте новости и блоги за 18–21 декабря. Составьте хронологию обследования морских платформ и найдите, кто первым предположил, что компания собирает новую бригаду.",
        "Use news and blogs from 18–21 December to reconstruct the sequence of offshore platform inspections. Who first suggested that a new team was being recruited?",
        "利用 12 月 18 至 21 日的新闻与博客，按时间还原海上平台检查过程。谁最先推测公司在招募新团队？",
      ),
      ui(
        "Сопоставьте это сообщение с заявлениями компании, эксперта и политиков. Для каждого сообщения укажите дату, автора и ссылку.",
        "Compare this claim with statements from the company, the expert and politicians. Give dates, authors and links.",
        "对照公司、专家和政治人物的发言。注明每条信息的日期、作者和链接。",
      ),
      ui(
        "Отделите подтверждённые сведения от предположений. Укажите, какое решение приняли на заседании, и дайте ссылку на источник.",
        "Separate confirmed facts from speculation. State the meeting’s decision and cite the source.",
        "区分已确认的事实与推测。写出会议决定并引用来源。",
      ),
    ],
    "labor-01": [
      ui(
        "Составьте таблицу за 18–21 декабря. Для каждого дня укажите число активных объявлений «АВЕНТЫ» и всего рынка, долю компании и её место по числу объявлений.",
        "For each day from 18 to 21 December, tabulate active job ads for Aventa and the whole market, Aventa’s share and its rank by ad count.",
        "逐日列出 12 月 18 至 21 日 Aventa 与市场有效招聘广告的数量、Aventa 的占比及排名。",
      ),
      ui(
        "Найдите два предложения инженеру буровой за 19 декабря. Сравните условия и рассчитайте середину каждой зарплатной вилки как среднее её границ.",
        "Find both drilling engineer offers for 19 December. Compare the terms and calculate each pay range midpoint by averaging its endpoints.",
        "找出 12 月 19 日的两条钻井工程师招聘信息。比较条件，并根据上下限的平均值计算各自的薪资中点。",
      ),
      ui(
        "Опишите, как менялись показатели. Сопоставьте объявления со сведениями о штате компании. Объясните, подтверждают ли данные расширение штата и чего из них узнать нельзя.",
        "Describe the changes and compare the ads with company staffing data. Discuss whether the records show staff growth and what remains unknown.",
        "描述指标变化并对照招聘信息与公司员工数据。说明能否确认扩招，以及仍无法判断的事项。",
      ),
    ],
  };

  const steps =
    spec.submissionMode === "single_pdf" && !spec.draft
      ? reports[spec.id]
      : undefined;
  const compare = [
    "parents-v1",
    "education-v1",
    "service-v1",
    "property-v1",
    "property-v2",
    "transport-v1",
  ].includes(spec.id);
  const prompt = (
    <p className="whitespace-pre-wrap break-words">{spec.prompt}</p>
  );
  if (!steps)
    return (
      <>
        {prompt}
        {compare || spec.id === "family-v1" || spec.intro ? (
          <div className="space-y-1 rounded-xl bg-muted/40 p-4 text-sm leading-6">
            {compare && (
              <p>
                {ui(
                  "В первых шести полях укажите размер каждой группы, число людей с нужным признаком и процент внутри группы. В остальных полях проверьте состав тех же групп. «Всего детей» означает сумму числа детей.",
                  "In the first six fields give each group’s size, matched count and percentage. Use the remaining fields to check those same groups. Total children means the sum of the numbers of children.",
                  "前六栏填写每组人数、符合条件的人数和组内占比。其余栏核对相同组的构成。子女总数指所有子女人数之和。",
                )}
              </p>
            )}
            {spec.id === "family-v1" && (
              <p>
                {ui(
                  "В поля внесите число людей, число детей и среднее по реестру. В выводах сравните две доли. Число женатых разделите на число мужчин, число замужних на число женщин.",
                  "Enter the counts of people and children and the mean for the register. Compare the proportion married among men with the proportion married among women.",
                  "填写名册中的人数、子女数和平均值。分别计算男性和女性的已婚比例并比较。",
                )}
              </p>
            )}
            <p>
              <strong>
                {ui("Метод расчёта.", "Calculation method.", "计算方法。")}
              </strong>{" "}
              {ui(
                "Опишите, кого включили в выборку и как считали показатели.",
                "Describe your sample and how you calculated the metrics.",
                "说明样本范围和指标计算方法。",
              )}
            </p>
            <p>
              <strong>
                {ui(
                  "Анализ и выводы.",
                  "Analysis and conclusions.",
                  "分析与结论。",
                )}
              </strong>{" "}
              {ui(
                "Ответьте на вопрос задания, подкрепите вывод двумя числами и укажите ограничение данных.",
                "Answer the question, support your conclusion with two numbers and mention one limitation of the data.",
                "回答问题，用两个数值支持结论并指出一项数据局限。",
              )}
            </p>
          </div>
        ) : null}
      </>
    );
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">
        {ui(
          "Что включить в отчёт",
          "What to include in the report",
          "报告要求",
        )}
      </h3>
      <ol className="space-y-3">
        {steps.map((step, i) => (
          <li className="flex gap-3 leading-6" key={i}>
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-teal-600/10 text-sm font-medium text-teal-800 dark:text-teal-300">
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      <p className="rounded-lg bg-muted/60 px-4 py-3 text-sm">
        {ui(
          "Сдайте один PDF с выводами и ссылками на источники из своего варианта. Используйте материалы за даты задания.",
          "Submit a single PDF with your conclusions and links to sources in your variant. Use the dates specified in the assignment.",
          "提交一个 PDF，写明结论和自己版本中的资料链接。请使用作业指定日期的资料。",
        )}
      </p>
      <details className="text-sm text-muted-foreground">
        <summary className="mb-2 cursor-pointer font-medium">
          {ui("Полное условие", "Full assignment", "完整题目")}
        </summary>
        {prompt}
      </details>
    </div>
  );
}

export function answerText(
  value: number | string,
  flag?: boolean,
  locale = "ru",
) {
  if (value === "н/д") return registryLabel(value, locale);
  if (flag && ["0", "1"].includes(String(value)))
    return (
      locale === "zh"
        ? ["否", "是"]
        : locale === "en"
          ? ["No", "Yes"]
          : ["Нет", "Да"]
    )[Number(value)];
  return typeof value === "number"
    ? value.toLocaleString(locale, { maximumFractionDigits: 10 })
    : value;
}

export function AnswerKey({
  spec,
  result,
}: {
  spec: CatalogSpec;
  result: ReviewData;
}) {
  const ui = useUiText();

  const { locale } = useDictionary();
  const fields = spec.fields;
  return (
    <div className="mt-3 divide-y text-sm">
      {result.expected.map((value, i) => (
        <div key={i} className="py-2">
          {spec.intro && i === fields.length - 3 && (
            <h4 className="mb-2 font-medium">
              {ui(
                "Проверка по всему реестру",
                "Full register check",
                "全名册核对",
              )}
            </h4>
          )}
          <dl className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <dt className="min-w-0 break-words text-muted-foreground">
              {result.labels?.[i] ?? fields[i]?.label}
            </dt>
            <dd className="tabular-nums">
              <b>
                {fields[i]?.flag
                  ? answerText(value, true, locale)
                  : registryLabel(
                      result.display?.[i] ?? answerText(value, false, locale),
                      locale,
                    )}
              </b>
            </dd>
          </dl>
        </div>
      ))}
    </div>
  );
}
