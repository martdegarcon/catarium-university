"use client";

import { localizedRegistry } from "@/lib/registry-label";
import { useDictionary } from "@/hooks/use-dictionary";
import { useQuery } from "@tanstack/react-query";
import type { Ministry, MinistryMember } from "./types";

type MinistriesResponse = {
  ministries: Ministry[];
};

type MinistryResponse = {
  ministry: Ministry;
  members: MinistryMember[]; // MinistryMember with relations
};

async function fetchMinistries(): Promise<MinistriesResponse> {
  const res = await fetch(`/api/politics/ministries`);
  if (!res.ok) {
    throw new Error("Ошибка при загрузке министерств");
  }
  return res.json();
}

async function fetchMinistry(id: string): Promise<MinistryResponse> {
  const res = await fetch(`/api/politics/ministries/${id}`);
  if (!res.ok) {
    throw new Error("Ошибка при загрузке министерства");
  }
  return res.json();
}

export function useMinistries() {
  const { locale } = useDictionary();
  const query = useQuery<MinistriesResponse, Error>({
    select: (data) => localizedRegistry(data, locale),
    queryKey: ["politics", "ministries"],
    queryFn: fetchMinistries,
    staleTime: 0,
    refetchInterval: 30000,
    refetchOnWindowFocus: false,
  });

  return {
    ministries: query.data?.ministries || [],
    isLoading: query.isLoading,
    error: query.error,
  };
}

export function useMinistry(id: string | null) {
  const { locale } = useDictionary();
  const query = useQuery<MinistryResponse, Error>({
    select: (data) => localizedRegistry(data, locale),
    queryKey: ["politics", "ministry", id],
    queryFn: () => fetchMinistry(id!),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return {
    ministry: query.data?.ministry,
    members: query.data?.members || [],
    isLoading: query.isLoading,
    error: query.error,
  };
}
