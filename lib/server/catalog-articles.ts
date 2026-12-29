import { publicationTime } from "../course-calendar";
import type { Pilot } from "./course-data";
import { extras } from "./catalog-runtime";

// Keep the scheduled article and labour bulletin on the same day. Only
// the main desk is public. Notes for teachers are read in the detail route.
export function extraArticles<S extends "News" | "LaborNews">(
  course: Pilot,
  sheet: S,
  lang: string,
  until: number,
  start?: string,
) {
  const labor = sheet === "LaborNews";
  const language = lang === "en" ? 1 : lang === "zh" ? 2 : 0;
  const time = (day: number) =>
    publicationTime(start ?? "2026-01-01", day, labor ? "18:00" : "18:30");
  const id = (value: string) =>
    (labor ? value : +value) as S extends "News" ? number : string;
  const press = new Map(
    extras(course.editorial, "Press").map((p) => [p.id, p]),
  );
  const desk = new Map(
    extras(course.editorial, "Coverage")
      .filter((c) => c.language === lang && c.desk === "0")
      .map((c) => [c.event_id, c]),
  );
  const events = extras(course.editorial, "Events")
    .filter((e) => e.language === lang && +e.day <= until)
    .map((e) => {
      const copy = desk.get(e.id) ?? e;
      return {
        id: id(labor ? e.labor_id : e.id),
        day_number: +e.day,
        language: lang,
        title: labor ? e.labor_title : copy.title,
        content: labor ? e.labor_content : copy.content,
        author: labor ? e.author : copy.author,
        category: e.category,
        reading_time: e.reading_time,
        image_url: e.image_url || null,
        published_at: start ? time(+e.day) : e.published_at + "T18:00:00.000Z",
      };
    });
  const articles = (course.rendered ?? [])
    .filter(
      (c) =>
        c.sheet === sheet &&
        +c.fields.day <= until &&
        (labor ? c.fields.id.includes("-") : +c.fields.id >= 1000000),
    )
    .map(({ fields: f }) => {
      const day = +f.day;
      const meta = press.get(f.id);
      return {
        id: id(f.id),
        day_number: day,
        language: lang,
        title: f["title_" + lang],
        content: f["body_" + lang],
        author: meta?.["author_" + lang] ?? f["by_" + lang],
        reading_time: meta?.["reading_time_" + lang],
        category:
          meta?.["category_" + lang] ??
          (labor
            ? ["Рынок труда", "Labour market", "劳动力市场"]
            : ["Новости", "News", "新闻"])[language],
        image_url: course.editorial?.[sheet]?.[f.id]?.image || null,
        published_at: time(day),
      };
    });
  return [...articles, ...events];
}
