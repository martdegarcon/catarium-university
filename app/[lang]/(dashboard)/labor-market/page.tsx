import { Suspense } from "react";
import { getDictionary, type Locale } from "../../dictionaries";
import { LaborMarketScreen } from "./ui/labor-market-screen";

export default async function LaborMarketPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dictionary = await getDictionary(lang as Locale);

  return (
    <Suspense fallback={<div className="animate-pulse">{dictionary.pages.laborMarket.loading}</div>}>
      <LaborMarketScreen locale={lang as Locale} dictionary={dictionary} />
    </Suspense>
  );
}
