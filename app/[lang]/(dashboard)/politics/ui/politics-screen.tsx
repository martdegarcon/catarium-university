"use client";
import { useSession } from "next-auth/react";

import { useSearchParams } from "next/navigation";
import type { Locale } from "../../../dictionaries";
import type { Dictionary } from "@/types/dictionary";
import type { PoliticsTab } from "../model/types";
import { PoliticsTabs } from "@/components/features/politics/politics-tabs";
import { PoliticiansTab } from "./politicians-tab";
import { MinistriesTab } from "./ministries-tab";
import { PoliticalGraph } from "@/components/features/politics/graph";
import { Journal } from "@/components/features/journal";
import { HomeTab } from "./home-tab";
import { PartiesTab } from "./parties-tab";
import { PoliticalStructureTab } from "./political-structure-tab";

type PoliticsScreenProps = {
  locale: Locale;
  dictionary: Dictionary;
};

const TABS: PoliticsTab[] = [
  "home",
  "persons",
  "parties",
  "political-structure",
  "ministries",
  "journal",
  "graph",
];

export function PoliticsScreen({ locale, dictionary }: PoliticsScreenProps) {
  const searchParams = useSearchParams();
  const tabFromUrl = searchParams.get("tab") as PoliticsTab | null;

  const tabs =
    useSession().data?.user.role === "teacher"
      ? TABS
      : TABS.filter((t) => t !== "home" && t !== "graph");
  const selectedTab =
    tabFromUrl && tabs.some((t) => t === tabFromUrl) ? tabFromUrl : tabs[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">
          {dictionary.pages.politics.title}
        </h1>
      </div>

      <PoliticsTabs
        tabs={tabs}
        selectedTab={selectedTab}
        dictionary={dictionary}
      />

      {/* Контент для каждой вкладки */}
      <div>
        {selectedTab === "graph" && <PoliticalGraph locale={locale} />}
        {selectedTab === "journal" && <Journal locale={locale} />}
        {selectedTab === "ministries" && (
          <MinistriesTab locale={locale} dictionary={dictionary} />
        )}
        {selectedTab === "home" && (
          <HomeTab locale={locale} dictionary={dictionary} />
        )}
        {selectedTab === "persons" && (
          <PoliticiansTab locale={locale} dictionary={dictionary} />
        )}
        {selectedTab === "parties" && (
          <PartiesTab locale={locale} dictionary={dictionary} />
        )}
        {selectedTab === "political-structure" && (
          <PoliticalStructureTab locale={locale} dictionary={dictionary} />
        )}
      </div>
    </div>
  );
}
