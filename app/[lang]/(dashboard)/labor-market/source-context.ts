import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { authOptions } from "@/lib/server/auth";
import { studyContext } from "@/lib/server/study";
import { calendarLabel, courseDate } from "@/lib/course-calendar";
import type { Locale } from "@/app/[lang]/dictionaries";

export async function sourceContext(lang: Locale) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role === "admin") notFound();
  const { active } = await studyContext(session.user.id);
  if (!active?.aventaStart) notFound();
  const start: string = active.aventaStart;
  return {
    active,
    start,
    date: (d: number) => calendarLabel(courseDate(start, d), lang),
    t: (ru: string, en: string, zh: string) =>
      lang === "ru" ? ru : lang === "zh" ? zh : en,
  };
}
