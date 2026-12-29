import { registryLabel } from "@/lib/registry-label";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { authOptions } from "@/lib/server/auth";
import { countryFor } from "@/lib/server/politics";

export default async function Universities({
  params,
}: {
  params: Promise<{ lang: string; id?: string[] }>;
}) {
  const { lang, id = [] } = await params;
  const session = await getServerSession(authOptions);
  if (!session || id.length > 1) notFound();
  const country = await countryFor(session.user.id);
  const t = (ru: string, en: string, zh: string) =>
    lang === "ru" ? ru : lang === "zh" ? zh : en;
  if (!country)
    return (
      <p>
        {t(
          "Для просмотра нужен учебный вариант.",
          "A study variant is required.",
          "需要学习版本。",
        )}
      </p>
    );
  const names = new Map<string, string>();
  for (const p of country.people)
    for (const e of p.education)
      if (e.university_uuid && e.university?.is_foreign === false)
        names.set(e.university_uuid, registryLabel(e.university.name, lang));
  const title = t("Университеты", "Universities", "高校");
  const root = "/" + lang + "/universities";
  if (!id.length)
    return (
      <section className="space-y-6">
        <h1 className="text-3xl font-bold">{title}</h1>
        <div className="grid grid-cols-2 gap-3">
          {[...names]
            .sort((a, b) => a[1].localeCompare(b[1], lang))
            .map(([key, name]) => (
              <Link
                className="flex items-center rounded-xl border bg-card p-5 font-medium hover:bg-muted"
                key={key}
                href={root + "/" + key}
              >
                {name}
              </Link>
            ))}
        </div>
      </section>
    );
  const name = names.get(id[0]);
  if (!name) notFound();
  const people = country.people
    .filter((p) => p.education.some((e) => e.university_uuid === id[0]))
    .sort((a, b) =>
      registryLabel(a.name, lang).localeCompare(
        registryLabel(b.name, lang),
        lang,
      ),
    );
  return (
    <section className="space-y-6">
      <Link className="text-sm underline" href={root}>
        ← {title}
      </Link>
      <h1 className="text-3xl font-bold">{name}</h1>
      <h2 className="text-xl font-semibold">
        {t(
          "Политики, учившиеся здесь",
          "Politicians who studied here",
          "曾在此就读的政治人物",
        )}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {people.map((p) => (
          <Link
            key={p.uuid}
            className="rounded-xl border bg-card p-4 hover:bg-muted"
            href={"/" + lang + "/politics/persons/" + p.uuid}
          >
            {registryLabel(p.name, lang)}
          </Link>
        ))}
      </div>
    </section>
  );
}
