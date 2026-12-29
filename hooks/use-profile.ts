"use client";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

type Profile = {
  surname?: string;
  givenName?: string;
  patronymic?: string;
  universityGroup?: string;
  avatar: string | null;
  course: string | null;
};
export function useProfile() {
  const { data } = useSession();
  return useQuery<Profile>({
    queryKey: ["profile", data?.user.id],
    enabled: !!data?.user.id,
    queryFn: async () => {
      const res = await fetch("/api/profile");
      if (!res.ok) throw new Error("Profile unavailable");
      return res.json();
    },
    staleTime: 60000,
  });
}
