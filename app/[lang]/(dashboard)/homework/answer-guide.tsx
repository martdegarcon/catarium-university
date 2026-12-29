import { useDictionary } from "@/hooks/use-dictionary";
import type { CatalogSpec } from "@/lib/homework-catalog";
import type { ReviewData } from "./review-sources";

const reports: Record<string, string[]> = {
  "country-01": [
    "На 27 декабря отберите действующих сотрудников Министерства энергетики. Найдите самый частый отечественный вуз. Считайте человека один раз на вуз и укажите всех лидеров при равенстве.",
    "Для каждого вуза-лидера сравните долю учившихся в нём среди сотрудников и среди остальных политиков. Для обеих долей укажите числитель и знаменатель.",
    "Определите место и долю «АВЕНТЫ» в финансировании производства за месяц. Уточните роль контрагента. Объясните, позволяют ли источники связать финансирование с образованием сотрудников.",
  ],
  "media-01": [
    "Откройте новости и блоги за 18–21 декабря. Составьте хронологию обследования морских платформ и найдите, кто первым предположил, что компания собирает новую бригаду.",
    "Сопоставьте это сообщение с заявлениями компании, эксперта и политиков. Для каждого сообщения укажите дату, автора и ссылку.",
    "Отделите подтверждённые сведения от предположений. Укажите, какое решение приняли на заседании, и дайте ссылку на источник.",
  ],
  "labor-01": [
    "Составьте таблицу за 18–21 декабря. Для каждого дня укажите число активных объявлений «АВЕНТЫ» и всего рынка, долю компании и её место по числу объявлений.",
    "Найдите два предложения инженеру буровой за 19 декабря. Сравните условия и рассчитайте середину каждой зарплатной вилки как среднее её границ.",
    "Опишите, как менялись показатели. Сопоставьте объявления со сведениями о штате компании. Объясните, подтверждают ли данные расширение штата и чего из них узнать нельзя.",
  ],
};

export function TaskGuide({ spec }: { spec: CatalogSpec }) {
  const { locale } = useDictionary();
  const steps =
    locale === "ru" && spec.submissionMode === "single_pdf" && !spec.draft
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
        {locale === "ru" &&
        (compare || spec.id === "family-v1" || spec.intro) ? (
          <div className="space-y-1 rounded-xl bg-muted/40 p-4 text-sm leading-6">
            {compare && (
              <p>
                В первых шести полях укажите размер каждой группы, число людей с
                нужным признаком и процент внутри группы. В остальных полях
                проверьте состав тех же групп. «Всего детей» означает сумму
                числа детей.
              </p>
            )}
            {spec.id === "family-v1" && (
              <p>
                В поля внесите число людей, число детей и среднее по реестру. В
                выводах сравните две доли. Число женатых разделите на число
                мужчин, число замужних на число женщин.
              </p>
            )}
            <p>
              <strong>Метод расчёта.</strong> Опишите, кого включили в выборку и
              как считали показатели.
            </p>
            <p>
              <strong>Анализ и выводы.</strong> Ответьте на вопрос задания,
              подкрепите вывод двумя числами и укажите ограничение данных.
            </p>
          </div>
        ) : null}
      </>
    );
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Что включить в отчёт</h3>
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
        Сдайте один PDF с выводами и ссылками на источники из своего варианта.
        Используйте материалы за даты задания.
      </p>
      <details className="text-sm text-muted-foreground">
        <summary className="mb-2 cursor-pointer font-medium">
          Полное условие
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
  const { locale } = useDictionary();
  const fields = spec.fields;
  return (
    <div className="mt-3 divide-y text-sm">
      {result.expected.map((value, i) => (
        <div key={i} className="py-2">
          {spec.intro && i === fields.length - 3 && (
            <h4 className="mb-2 font-medium">Проверка по всему реестру</h4>
          )}
          <dl className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <dt className="min-w-0 break-words text-muted-foreground">
              {result.labels?.[i] ?? fields[i]?.label}
            </dt>
            <dd className="tabular-nums">
              <b>
                {fields[i]?.flag
                  ? answerText(value, true, locale)
                  : (result.display?.[i] ?? answerText(value, false, locale))}
              </b>
            </dd>
          </dl>
        </div>
      ))}
    </div>
  );
}
