import { db } from "@/lib/server/db";
import {
  extras,
  assignField,
  readSettings,
} from "@/lib/server/catalog-runtime";
import { getDictionary, type Locale } from "../../dictionaries";
import CatariumLanding from "./ui/catarium-landing";

export default async function CatariumPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang as Locale);

  const { editorial } = await readSettings(db());
  const copy = structuredClone(dict.pages.catarium);
  for (const [key, row] of Object.entries(editorial?.Country ?? {}))
    if (row[lang] !== undefined) assignField(copy, key, row[lang]);
  return (
    <CatariumLanding
      lang={lang}
      dict={copy}
      images={editorial?.CountryImages}
      paragraphs={extras(editorial, "Country").map((r) => r[lang])}
      gallery={extras(editorial, "CountryImages").map((r) => ({
        src: r.image,
        caption: r[lang],
      }))}
    />
  );
}
