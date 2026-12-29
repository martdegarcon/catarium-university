import { getDictionary, type Locale } from "../../dictionaries";
import { VacanciesTab } from "../labor-market/ui/vacancies-tab";
export default async function VacanciesPage({
  params,
}: {
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const dictionary = await getDictionary(lang);
  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">
        {dictionary.pages.vacancies.title}
      </h1>
      <VacanciesTab locale={lang as Locale} dictionary={dictionary} />
    </div>
  );
}
