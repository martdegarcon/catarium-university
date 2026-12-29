import { z } from "zod";
import { dateArticle } from "../course-calendar";
import type { courseAt } from "./course-data";
import type { Offer } from "./market";
import { isProject, type Crisis } from "./crisis";
import { editionExtra, type press } from "./press";
import { previewCalendar } from "./study";
export type CrisisPreview = import("./scenario-preview").ScenarioPreview;
export const projectionInput = z.strictObject({
  groupId: z.uuid(),
  assignmentId: z.union([z.uuid(), z.literal("group")]),
  startDay: z.coerce.number().int().min(1).max(180),
  locale: z.enum(["ru", "en", "zh"]).default("ru"),
});
export type Listing = Offer & { title: string; company: { name: string } };
export function listing(j: Listing) {
  return {
    id: j.id,
    companyId: j.company_id,
    company: j.company.name,
    title: j.title,
    project: isProject(j),
    salary_min: j.salary_min,
    salary_max: j.salary_max,
  };
}
export function newsSlot(
  day: number,
  lang: string,
  origin: string,
  variant: number,
  course: Awaited<ReturnType<typeof courseAt>>,
  source: typeof press,
  periods: Crisis[],
) {
  const article = source.find((p) => p.day_number === day && !p.company);
  if (!article) throw new Error("Missing news slot");
  const post = editionExtra(article, variant, course, periods);
  const { id, title, content, published_at } = dateArticle(
    post,
    previewCalendar(day) || day <= 4 ? origin : undefined,
    lang,
  );
  return { id, title, content, clock: published_at.slice(11, 16) };
}
