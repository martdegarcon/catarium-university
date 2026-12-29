"use client";
import { useCalendar, CourseDate } from "../course-date";
import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/app/[lang]/dictionaries";
export function NewsNavbar({ locale, day }: { locale: Locale; day?: number }) {
  const start = useCalendar();
  if (start)
    return (
      <header className="mb-5 text-sm font-medium text-muted-foreground">
        {day && <CourseDate day={day} lang={locale} />}
      </header>
    );
  return (
    <header className="mb-6 mx-auto">
      <div className="bg-black text-neutral-100 text-center text-sm py-2.5">
        {
          {
            ru: "Катариум · Учебный день",
            en: "Catarium · Study day",
            zh: "卡塔里乌姆 · 教学日",
          }[locale]
        }{" "}
        {day ?? "…"} / 180
      </div>
      <div className="flex justify-center items-center py-2">
        <Link href={`/${locale}`}>
          <Image
            unoptimized
            width={130}
            height={90}
            src="/icons/logo.svg"
            alt="Catarium"
            className="w-[130px] h-[90px] dark:invert"
          />
        </Link>
      </div>
    </header>
  );
}
