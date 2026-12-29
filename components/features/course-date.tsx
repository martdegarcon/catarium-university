"use client";
import { createContext, useContext } from "react";
import { courseDate, calendarLabel } from "@/lib/course-calendar";
const Calendar = createContext<string | undefined>(undefined);
export const CalendarProvider = Calendar.Provider;
export function useCalendar() {
  return useContext(Calendar);
}
export function CourseDate({
  day,
  lang,
  prefix = "",
}: {
  day: number;
  lang: string;
  prefix?: string;
}) {
  const start = useCalendar();
  if (!start)
    return (
      <>
        {prefix}
        {prefix ? " " : ""}
        {day}
      </>
    );
  const date = courseDate(start, day);
  return <>{calendarLabel(date, lang)}</>;
}
