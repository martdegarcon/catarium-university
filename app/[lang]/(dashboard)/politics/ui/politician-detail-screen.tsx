"use client";
import { useSession } from "next-auth/react";
import { useListSuffix } from "@/hooks/use-list-filters";

import { Transfers } from "@/components/features/personnel";
import { Biography } from "./biography";
import { ProfileLinks } from "./profile-links";
import { Consequences } from "@/components/features/consequences";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { PublicationReturn } from "@/components/features/news/publication-return";
import Image from "next/image";
import {
  ArrowLeft,
  User,
  Calendar,
  MapPin,
  Users,
  GraduationCap,
  Shield,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PoliticianDetailSkeleton } from "@/components/features/politics/politician-detail-skeleton";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import { usePolitician } from "../model/usePoliticians";
import { formatChildren } from "@/lib/utils/format-children";

type PoliticianDetailScreenProps = {
  locale: Locale;
  dictionary: Dictionary;
  politicianId: string;
};

const formatDate = (
  dateString: string | null | undefined,
  locale: Locale,
): string => {
  if (!dateString) return "";

  const date = new Date(dateString);
  const localeMap: Record<Locale, string> = {
    ru: "ru-RU",
    en: "en-US",
    zh: "zh-CN",
  };

  return date.toLocaleDateString(localeMap[locale], {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
};

export function PoliticianDetailScreen({
  locale,
  dictionary,
  politicianId,
}: PoliticianDetailScreenProps) {
  const t = (ru: string, en: string, zh: string) => ({ ru, en, zh })[locale];
  const teacher = useSession().data?.user.role === "teacher";
  const suffix = useListSuffix();
  const origin = useSearchParams().get("ministry");
  const router = useRouter();
  const params = useParams();
  const lang = (params?.lang as Locale) || locale;

  const { politician, isLoading, error } = usePolitician(politicianId);

  if (isLoading) {
    return <PoliticianDetailSkeleton />;
  }

  if (error || !politician) {
    return (
      <div className="w-full space-y-4">
        <Button
          variant="outline"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          {dictionary.pages.politics.labels.back}
        </Button>
        <div className="rounded-lg border border-destructive p-6 text-center text-sm text-destructive">
          {dictionary.pages.politics.error}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Кнопка "Назад" */}
      <PublicationReturn locale={locale}>
        <Link
          href={
            origin &&
            politician.ministries?.some((m) => m.ministry_uuid === origin)
              ? `/${lang}/politics/ministries/${origin}`
              : `/${lang}/politics?tab=persons${suffix}`
          }
        >
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {dictionary.pages.politics.labels.back}
          </Button>
        </Link>
      </PublicationReturn>

      <div className="flex">
        {/* Левая колонка - Основная информация */}
        <div className="flex w-full min-w-0 flex-col gap-6">
          {/* Заголовок и фото */}
          <div className="flex items-start gap-6">
            <div className="flex-shrink-0">
              {politician.avatar_path ? (
                <Image
                  unoptimized
                  width={128}
                  height={128}
                  src={politician.avatar_path}
                  alt={politician.name}
                  className="h-32 w-32 rounded-full object-cover border-4 border-border/50"
                  onError={(e) => {
                    e.currentTarget.style.visibility = "hidden";
                  }}
                />
              ) : (
                <div className="h-32 w-32 rounded-full border-4 border-border/50 bg-muted/30 flex items-center justify-center">
                  <User className="h-16 w-16 text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h1 className="text-4xl font-bold mb-2">{politician.name}</h1>
              {teacher && (
                <Link
                  className="text-sm underline underline-offset-4"
                  href={`/${locale}/politics?tab=graph&person=${politician.uuid}`}
                >
                  {dictionary.pages.politics.tabs.graph}
                </Link>
              )}
              {politician.gender && (
                <p className="text-lg text-muted-foreground">
                  {dictionary.pages.politics.labels.gender}:{" "}
                  {politician.gender.name}
                </p>
              )}
            </div>
          </div>

          <Biography
            key={politician.uuid}
            person={politician}
            locale={locale}
          />
          <Transfers history={politician.transfers ?? []} locale={locale} />
          {/* Основная информация */}
          <div className="grid grid-cols-2 gap-6">
            <div className="rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6 space-y-4">
              <h2 className="text-2xl font-semibold mb-4">
                {t("Основная информация", "Personal details", "基本信息")}
              </h2>

              <div className="grid grid-cols-2 gap-4">
                {politician.birthday && (
                  <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-muted-foreground">
                        {dictionary.pages.politics.labels.birthday}
                      </span>
                    </div>
                    <p className="text-base font-semibold text-foreground">
                      {formatDate(politician.birthday, locale)}
                    </p>
                  </div>
                )}

                {politician.province && (
                  <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-muted-foreground">
                        {dictionary.pages.politics.labels.province}
                      </span>
                    </div>
                    <p className="text-base font-semibold text-foreground">
                      {politician.province.name}
                    </p>
                  </div>
                )}

                {politician.is_married !== null && (
                  <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-muted-foreground">
                        {dictionary.pages.politics.labels.isMarried}
                      </span>
                    </div>
                    <p className="text-base font-semibold text-foreground">
                      {politician.is_married
                        ? dictionary.pages.politics.labels.marriedStatus
                        : dictionary.pages.politics.labels.notMarriedStatus}
                    </p>
                  </div>
                )}

                {politician.children != null && (
                  <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-muted-foreground">
                        {dictionary.pages.politics.labels.children}
                      </span>
                    </div>
                    <p className="text-base font-semibold text-foreground">
                      {locale === "ru"
                        ? formatChildren(politician.children, locale)
                        : politician.children}
                    </p>
                  </div>
                )}

                {politician.military_service !== null && (
                  <div className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Shield className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-muted-foreground">
                        {dictionary.pages.politics.labels.militaryService}
                      </span>
                    </div>
                    <p className="text-base font-semibold text-foreground">
                      {politician.military_service
                        ? dictionary.pages.politics.labels.militaryServiceYes
                        : dictionary.pages.politics.labels.militaryServiceNo}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Образование */}
            {politician.education && politician.education.length > 0 && (
              <div className="rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6 space-y-4">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                  <GraduationCap className="h-6 w-6" />
                  {dictionary.pages.politics.labels.education}
                </h2>
                <div className="space-y-3">
                  {politician.degree_field && (
                    <p>
                      {t(
                        "Учёная степень · " +
                          politician.degree_field.toLowerCase() +
                          " науки",
                        "Academic degree · " + politician.degree_field,
                        "学位领域 · " + politician.degree_field,
                      )}
                    </p>
                  )}
                  {politician.education.map((edu) => (
                    <div
                      key={edu.uuid}
                      className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4"
                    >
                      {edu.education_level && (
                        <p className="font-semibold text-foreground mb-1">
                          {edu.education_level}
                        </p>
                      )}
                      {edu.university && (
                        <p className="text-muted-foreground">
                          {edu.university.is_foreign === false &&
                          edu.university_uuid ? (
                            <Link
                              className="underline underline-offset-4"
                              href={`/${locale}/universities/${edu.university_uuid}`}
                            >
                              {edu.university.name}
                            </Link>
                          ) : (
                            edu.university.name
                          )}
                          {edu.university.is_foreign && (
                            <span className="ml-2 text-xs">
                              {t("(зарубежное)", "(abroad)", "（境外）")}
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {politician.property_types && (
              <section className="rounded-2xl border border-border/50 bg-muted/50 p-6 space-y-3">
                <h2 className="text-2xl font-semibold">
                  {t("Имущество", "Property", "财产")}
                </h2>
                <p>
                  {politician.property_types.join(", ") ||
                    t(
                      "Нет зарегистрированного имущества",
                      "No registered property",
                      "无登记财产",
                    )}
                </p>
              </section>
            )}

            {/* Партии */}
            {politician.parties && politician.parties.length > 0 && (
              <div className="rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6 space-y-4">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                  <Building2 className="h-6 w-6" />
                  {dictionary.pages.politics.labels.politicalParty}
                </h2>
                <div className="space-y-3">
                  {politician.parties.map((member) => (
                    <div
                      key={member.uuid}
                      className="rounded-xl border border-border/50 bg-muted/40 backdrop-blur-md p-4"
                    >
                      {member.political_party && (
                        <p className="font-semibold text-foreground mb-1">
                          <Link
                            className="hover:underline"
                            href={`/${lang}/politics/parties/${member.political_party.uuid}`}
                          >
                            {member.political_party.name}
                          </Link>
                        </p>
                      )}
                      {member.position && (
                        <p className="text-sm text-muted-foreground">
                          {dictionary.pages.politics.labels.position}:{" "}
                          {member.position.name}
                        </p>
                      )}
                      {member.is_active !== null && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {member.is_active
                            ? dictionary.pages.politics.labels.isActive
                            : t("Неактивен", "Inactive", "非在任")}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Правая колонка - Дополнительная информация */}
          <div className="space-y-6">
            {/* Министерства */}
            {politician.ministries && politician.ministries.length > 0 && (
              <div className="rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6">
                <h3 className="text-lg font-semibold mb-3">
                  {dictionary.pages.politics.labels.ministryMembers}
                </h3>
                <div className="space-y-2">
                  {politician.ministries.map((member) => (
                    <div
                      key={member.uuid}
                      className="rounded-lg border border-border/50 bg-muted/40 p-3 text-sm"
                    >
                      {member.ministry && (
                        <p className="font-medium">
                          <Link
                            className="hover:underline"
                            href={`/${lang}/politics/ministries/${member.ministry.uuid}`}
                          >
                            {member.ministry.name}
                          </Link>
                        </p>
                      )}
                      {member.position && (
                        <p className="text-xs text-muted-foreground">
                          {member.position.name}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Правительство */}
            {politician.government && politician.government.length > 0 && (
              <div className="rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6">
                <h3 className="text-lg font-semibold mb-3">
                  {dictionary.pages.politics.labels.governmentMembers}
                </h3>
                <div className="space-y-2">
                  {politician.government.map((gov) => (
                    <div
                      key={gov.uuid}
                      className="rounded-lg border border-border/50 bg-muted/40 p-3 text-sm"
                    >
                      {gov.position && (
                        <p className="font-medium">{gov.position.name}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Consequences scope="person" id={politicianId} locale={locale} />
          {teacher && (
            <ProfileLinks
              key={politician.uuid}
              locale={locale}
              connections={politician.connections}
            />
          )}
        </div>
      </div>
    </div>
  );
}
