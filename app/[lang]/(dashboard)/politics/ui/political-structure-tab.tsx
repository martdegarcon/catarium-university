"use client";

import { registryLabel } from "@/lib/registry-label";
import { useState } from "react";
import { Transfers, CabinetDate } from "@/components/features/personnel";
import { useGovernment } from "../model/useGovernment";
import { useMinistries } from "../model/useMinistries";
import { usePoliticsStatistics } from "../model/usePoliticsStatistics";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import { Building2, Users, Shield } from "lucide-react";
import Link from "next/link";

type PoliticalStructureTabProps = {
  locale: Locale;
  dictionary: Dictionary;
};

export function PoliticalStructureTab({
  locale,
  dictionary,
}: PoliticalStructureTabProps) {
  const [day, select] = useState<number>();
  const {
    government,
    state,
    isLoading: governmentLoading,
  } = useGovernment(day);
  const { ministries, isLoading: ministriesLoading } = useMinistries();
  const { statistics, isLoading: statsLoading } = usePoliticsStatistics();

  const isLoading = governmentLoading || ministriesLoading || statsLoading;

  if (isLoading) {
    return (
      <div className="w-full animate-pulse rounded-lg border border-border/50 bg-muted/50 p-6 text-center text-sm text-muted-foreground">
        {dictionary.pages.politics.loading}
      </div>
    );
  }

  // Группируем правительство по позициям
  const governmentByPosition = new Map<string, typeof government>();
  government.forEach((member) => {
    if (member.position) {
      const positionName = member.position.name;
      if (!governmentByPosition.has(positionName)) {
        governmentByPosition.set(positionName, []);
      }
      governmentByPosition.get(positionName)!.push(member);
    }
  });

  return (
    <div className="space-y-8">
      {/* Общая информация */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <Shield className="h-6 w-6 text-muted-foreground" />
            <h3 className="text-lg font-semibold">
              {dictionary.pages.politics.labels.government}
            </h3>
          </div>
          <p className="text-3xl font-bold">
            {statistics?.governmentMembers || 0}
          </p>
          <p className="text-sm text-muted-foreground">
            {dictionary.pages.politics.stats.members}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <Building2 className="h-6 w-6 text-muted-foreground" />
            <h3 className="text-lg font-semibold">
              {dictionary.pages.politics.labels.ministries}
            </h3>
          </div>
          <p className="text-3xl font-bold">
            {statistics?.totalMinistries || 0}
          </p>
          <p className="text-sm text-muted-foreground">
            {dictionary.pages.politics.stats.totalMinistries}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-muted/50 backdrop-blur-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <Users className="h-6 w-6 text-muted-foreground" />
            <h3 className="text-lg font-semibold">
              {dictionary.pages.politics.labels.parties}
            </h3>
          </div>
          <p className="text-3xl font-bold">{statistics?.activeParties || 0}</p>
          <p className="text-sm text-muted-foreground">
            {dictionary.pages.politics.stats.activeParties}
          </p>
        </div>
      </div>

      {/* Схема власти */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">
          {dictionary.pages.politics.labels.politicalStructure}
        </h2>

        {state ? (
          <CabinetDate
            locale={locale}
            day={state.day}
            limit={state.limit}
            version={state.version}
            select={select}
            empty={!state.history.length}
          />
        ) : (
          <p role="alert">
            {locale === "ru"
              ? "Не удалось загрузить правительство"
              : locale === "en"
                ? "Cabinet unavailable"
                : "内阁信息不可用"}
          </p>
        )}

        {/* Правительство */}
        {government.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <Shield className="h-5 w-5" />
              {dictionary.pages.politics.labels.government}
            </h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from(governmentByPosition.entries()).map(
                ([positionName, members]) => (
                  <div
                    key={positionName}
                    className={`rounded-xl border border-border/50 bg-muted/50 backdrop-blur-xl p-4 ${positionName === registryLabel("Министр", locale) ? "lg:col-span-2" : ""}`}
                  >
                    <h4 className="font-semibold mb-3 text-foreground">
                      {positionName}
                    </h4>
                    <div
                      className={
                        positionName === registryLabel("Министр", locale)
                          ? "grid grid-cols-2 gap-3"
                          : "space-y-2"
                      }
                    >
                      {members.map((member) => (
                        <Link
                          key={member.uuid}
                          href={`/${locale}/politics/persons/${member.politician_uuid}`}
                          className="block text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <span className="text-foreground font-medium">
                            {member.politician?.name ||
                              { ru: "Неизвестно", en: "Unknown", zh: "未知" }[
                                locale
                              ]}
                          </span>
                          {member.portfolio && (
                            <span className="block text-xs">
                              {member.portfolio}
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        )}

        {state && <Transfers history={state.history} locale={locale} />}
        {/* Министерства */}
        {ministries.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {dictionary.pages.politics.labels.ministries}
            </h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {ministries.map((ministry) => (
                <Link
                  key={ministry.uuid}
                  href={`/${locale}/politics/ministries/${ministry.uuid}`}
                  className="block rounded-xl border border-border/50 bg-muted/50 backdrop-blur-xl p-4 hover:bg-muted/60 transition-colors"
                >
                  <h4 className="font-semibold mb-2 text-foreground">
                    {ministry.name}
                  </h4>
                  {ministry.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {ministry.description}
                    </p>
                  )}
                  {ministry.numbers !== null &&
                    ministry.numbers !== undefined && (
                      <p className="text-xs text-muted-foreground mt-2">
                        {dictionary.pages.politics.labels.membersCount}:{" "}
                        {ministry.numbers}
                      </p>
                    )}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Информационное сообщение */}
        <div className="rounded-lg border border-border/50 bg-muted/50 backdrop-blur-xl p-6">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {
              {
                ru: "Политическое устройство представляет собой систему государственного управления, включающую правительство, министерства и политические партии. Правительство формирует общую политику, министерства отвечают за конкретные направления деятельности, а партии представляют различные политические взгляды.",
                en: "The government sets policy, ministries manage individual areas and parties represent different political views.",
                zh: "政府制定总体政策，各部门分管具体事务，政党代表不同政治观点。",
              }[locale]
            }
          </p>
        </div>
      </div>
    </div>
  );
}
