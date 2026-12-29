// The simulation uses civil days. Do not let a viewer's local zone roll a date back.
export function courseDay(start: string, date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 0;
  const days = (Date.parse(date) - Date.parse(start)) / 86400000;
  return Number.isInteger(days) ? days + 1 : 0;
}
export function courseDate(start: string, day: number) {
  const date = new Date(start + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + day - 1);
  return date.toISOString().slice(0, 10);
}
export function calendarLabel(date: string, lang: string, time = false) {
  return new Intl.DateTimeFormat(
    lang === "en" ? "en-GB" : lang === "zh" ? "zh-CN" : "ru-RU",
    {
      timeZone: "UTC",
      year: "numeric",
      month: "long",
      day: "numeric",
      ...(time ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } : {}),
    },
  ).format(new Date(date));
}
export function publicationTime(start: string, day: number, clock: string) {
  return courseDate(start, day) + "T" + clock + ":00.000Z";
}
export function mainHour(day: number) {
  return 9 + 2 * ((day * 37 + Math.floor(day / 3)) % 5);
}
export function calendarCopy(text: string, start: string, lang: string) {
  const date = (_: string, n: string) =>
    calendarLabel(courseDate(start, Number(n)), lang);
  return text
    .replace(/(\d+)-го учебного дня/g, date)
    .replace(/до конца дня (\d+)/g, (_, n) => "до конца " + date("", n))
    .replace(/(?:study )?day (\d+)/gi, date)
    .replace(
      /截至第(\d+)(?:个教学日|天)(?:结束)?/g,
      (_, n) => "截至" + date("", n),
    )
    .replace(/г\.\./g, "г.");
}
export function dateArticle<
  T extends {
    id: number;
    day_number: number;
    published_at: string;
    title: string;
    content: string;
  },
>(item: T, start: string | undefined, lang: string, labor = false): T {
  if (!start) return item;
  const d = item.day_number;
  const clock = labor
    ? "17:30"
    : item.id <= 180
      ? String(mainHour(d)).padStart(2, "0") + ":00"
      : item.published_at.slice(11, 16);
  return {
    ...item,
    published_at: publicationTime(start, d, clock),
    title: labor
      ? item.title.replace(/ · (день \d+|day \d+|第\d+天)$/i, "")
      : item.title,
    content: calendarCopy(item.content, start, lang),
  };
}
