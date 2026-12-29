import { CatalogImage } from "@/components/features/catalog-image";
import { Consequences } from "@/components/features/consequences";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/server/auth";
import { countryFor, displayCountry } from "@/lib/server/politics";
import { getDictionary, type Locale } from "../../../../dictionaries";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default async function MinistryPage({
  params,
}: {
  params: Promise<{ lang: Locale; id: string }>;
}) {
  const { lang, id } = await params;
  const userId = (await getServerSession(authOptions))?.user?.id;
  if (!userId || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))
    notFound();
  const original = await countryFor(userId);
  const country = original && displayCountry(original);
  const ministry = country?.ministries.find((m) => m.uuid === id);
  if (!country || !ministry) notFound();
  const team = country.people.flatMap((p) =>
    p.ministries
      .filter((m) => m.ministry_uuid === id)
      .map((m) => ({ ...m, politician_uuid: p.uuid, politician: p })),
  );
  const p = (await getDictionary(lang)).pages.politics;
  return (
    <article className="max-w-6xl space-y-7">
      <Link
        className="inline-flex items-center gap-2 text-sm hover:underline"
        href={`/${lang}/politics?tab=ministries`}
      >
        <ArrowLeft size={16} />
        {p.labels.ministries}
      </Link>
      <header className="space-y-3 rounded-2xl border bg-card p-6">
        <CatalogImage src={ministry.image} small />
        <h1 className="text-3xl font-bold tracking-tight">{ministry.name}</h1>
        {ministry.description && (
          <p className="text-muted-foreground">{ministry.description}</p>
        )}
      </header>
      <h2 className="text-xl font-semibold">
        {p.labels.ministryMembers} · {team.length}
      </h2>
      {!team.length && <p>{p.emptyState.noPoliticians}</p>}
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {team.map((m) => (
          <Link
            key={m.uuid}
            href={`/${lang}/politics/persons/${m.politician_uuid}?ministry=${id}`}
            className="flex items-center justify-between gap-3 rounded-xl border bg-card p-5 hover:bg-muted focus-visible:ring-2"
          >
            <div>
              <h3 className="font-semibold">{m.politician.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {m.position?.name}
              </p>
              <span className="text-xs text-muted-foreground">
                {m.is_active ? p.labels.isActive : p.labels.notActive}
              </span>
            </div>
            <ArrowRight className="size-4 shrink-0" />
          </Link>
        ))}
      </div>
      <Consequences scope="ministry" id={id} locale={lang} />
    </article>
  );
}
