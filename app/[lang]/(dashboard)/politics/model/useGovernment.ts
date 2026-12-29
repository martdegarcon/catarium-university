"use client";

import { useQuery } from "@tanstack/react-query";
import type { Government } from "./types";

type GovernmentResponse = {
  day: number;
  limit: number;
  version: number;
  history: import("@/lib/server/personnel").Transfer[];
  government: Government[];
};

async function fetchGovernment(day?: number): Promise<GovernmentResponse> {
  const res = await fetch(
    "/api/politics/government" + (day ? "?day=" + day : ""),
  );
  if (!res.ok) {
    throw new Error("Ошибка при загрузке правительства");
  }
  return res.json();
}

export function useGovernment(day?: number) {
  const query = useQuery<GovernmentResponse, Error>({
    queryKey: ["politics", "government", day],
    queryFn: () => fetchGovernment(day),
    staleTime: 0,
    refetchInterval: 30000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return {
    state: query.data,
    government: query.data?.government || [],
    isLoading: query.isLoading,
    error: query.error,
  };
}
