import { getDictionary, type Locale } from "../../../../dictionaries";
import { VacancyDetail } from "../../ui/vacancy-detail";

export default async function VacancyPage({
  params,
}: {
  params: Promise<{ lang: Locale; id: string }>;
}) {
  const { lang, id } = await params;
  return (
    <VacancyDetail
      id={id}
      locale={lang}
      dictionary={await getDictionary(lang)}
    />
  );
}
