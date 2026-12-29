"use client";

import { courseDate, courseDay } from "@/lib/course-calendar";

// Schedules persist a 1-based offset. Teachers edit dates in the selected group's calendar.
export function CourseDateInput({
  origin,
  day,
  min = 1,
  max = 180,
  onDay,
  ...props
}: Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "min" | "max" | "onChange"
> & {
  origin: string;
  day: number;
  min?: number;
  max?: number;
  onDay: (day: number) => void;
}) {
  return (
    <input
      {...props}
      type="date"
      min={courseDate(origin, min)}
      max={courseDate(origin, max)}
      value={day ? courseDate(origin, day) : ""}
      onChange={(e) => onDay(courseDay(origin, e.target.value))}
    />
  );
}
