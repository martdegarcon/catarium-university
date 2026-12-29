import { registryLabel } from "@/lib/registry-label";
import type { Politician } from "../model/types";
import type { Locale } from "../../../dictionaries";
import {
  offices,
  focus,
  biographyLabels as copy,
} from "@/lib/biography-labels";
import { ChevronDown } from "lucide-react";

export function Biography({
  person: p,
  locale,
}: {
  person: Politician;
  locale: Locale;
}) {
  const t = copy[locale];
  const index = { ru: 0, en: 1, zh: 2 }[locale];
  const roles = [
    ...(p.government
      ?.filter(
        (m) =>
          m.is_active && m.position?.name !== registryLabel("Министр", locale),
      )
      .map((m) => m.position?.name) ?? []),
    ...(p.ministries
      ?.filter((m) => m.is_active)
      .map((m) =>
        [m.position?.name, m.ministry?.name].filter(Boolean).join(" · "),
      ) ?? []),
    ...(p.parties
      ?.filter((m) => m.is_active && m.political_party)
      .map((m) => t.party + " · " + m.political_party?.name) ?? []),
  ].filter(Boolean);
  const schools = p.education ?? [];
  const origin = p.province?.name;
  const year = p.birthday?.slice(0, 4);
  const female = p.gender?.name === "Женский";
  const ru = [
    origin && year
      ? `${p.name} ${female ? "родилась" : "родился"} в ${year} году в провинции ${origin}.`
      : null,
    schools.length === 2
      ? female
        ? "Получила два высших образования."
        : "Получил два высших образования."
      : schools.length === 1
        ? female
          ? "Получила высшее образование."
          : "Получил высшее образование."
        : null,
    p.degree_field
      ? `Область учёной степени — ${p.degree_field.toLowerCase()} науки.`
      : null,
    p.military_service === true
      ? female
        ? "Проходила военную службу."
        : "Проходил военную службу."
      : null,
  ]
    .filter(Boolean)
    .join(" ");
  const periods = p.career?.periods ?? [];
  return (
    <section
      className="rounded-2xl border bg-card px-6 py-5 space-y-3"
      aria-labelledby="bio-title"
    >
      <div className="flex justify-between gap-3 items-center">
        <h2 className="text-xl font-semibold" id="bio-title">
          {t.title}
        </h2>
        <span className="text-sm text-muted-foreground">{t.source}</span>
      </div>
      <p className="leading-relaxed">
        {locale === "ru" && (female || p.gender?.name === "Мужской")
          ? ru
          : [
              origin && [t.birth, origin, year].join(" · "),
              schools.length ? t.education + " · " + schools.length : null,
              p.degree_field && t.degree + " · " + p.degree_field,
            ]
              .filter(Boolean)
              .join(" / ")}
      </p>
      <ul className="flex flex-wrap gap-2 text-sm">
        {roles.map((role) => (
          <li className="bg-muted rounded-md py-1 px-2" key={role}>
            {role}
          </li>
        ))}
      </ul>
      <details className="group border-t pt-3">
        <summary className="flex items-center gap-2 cursor-pointer font-medium list-none">
          <ChevronDown className="size-4 group-open:rotate-180" />
          {t.path}
        </summary>
        {periods.length ? (
          <>
            <p className="text-sm text-muted-foreground mt-3">
              {t.note} · v{p.career?.version}
            </p>
            <ol className="mt-4 ml-2 border-l pl-6">
              {periods.map((item) => (
                <li
                  key={item.from}
                  className="relative grid grid-cols-[7rem_1fr] gap-4 pb-4 last:pb-0"
                >
                  <span className="absolute -left-[29px] top-2 size-2 rounded-full bg-primary" />
                  <time className="text-sm tabular-nums pt-0.5">
                    {item.from}
                    {item.to !== item.from && "–" + item.to}
                  </time>
                  <div>
                    <p className="font-medium">
                      {t[item.kind]}
                      {item.kind === "study" && " · " + (item.index + 1)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {item.kind === "study"
                        ? p.education?.[item.index]?.university?.name
                        : item.kind === "service"
                          ? null
                          : offices[item.sector][index]}
                      {item.kind === "policy" && (
                        <span className="block">
                          {t.project} · {focus[item.sector][index]}
                        </span>
                      )}
                    </p>
                  </div>
                </li>
              ))}
              {roles.length > 0 && (
                <li className="relative grid grid-cols-[7rem_1fr] gap-4 border-t pt-3">
                  <span className="absolute -left-[29px] top-5 size-2 rounded-full bg-primary" />
                  <span>{t.current}</span>
                  <span>{roles.join(" / ")}</span>
                </li>
              )}
            </ol>
          </>
        ) : (
          <p>{t.missing}</p>
        )}
      </details>
    </section>
  );
}
