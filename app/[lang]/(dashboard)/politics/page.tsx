import { Suspense } from "react";
import { getDictionary, type Locale } from "../../dictionaries";
import { PoliticsScreen } from "./ui/politics-screen";

export default async function PoliticsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dictionary = await getDictionary(lang as Locale);

  return (
    <Suspense fallback={<div className="animate-pulse">{dictionary.pages.politics.loading}</div>}>
      <PoliticsScreen locale={lang as Locale} dictionary={dictionary} />
    </Suspense>
  );
}