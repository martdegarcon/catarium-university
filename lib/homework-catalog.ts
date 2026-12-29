import { calendarLabel, courseDate } from "./course-calendar";
import { z } from "zod";
import type { Spec } from "./server/tasks";
import { mixedDefinition } from "./homework-builder";

export const dayNumber = z.int().min(1).max(180);
const original = z.enum(["ru", "en", "zh"]);
export const settings = z.object({
  submissionMode: z.enum(["fields", "single_pdf"]),
  firstDay: dayNumber,
  lastDay: dayNumber,
  originalLanguage: original,
  facts: z.array(
    z.object({
      statement: z.string().trim(),
      source: z.string().trim(),
      explanation: z.string().trim(),
    }),
  ),
  archive: z.enum(["media", "labor", "country"]).optional(),
  draftId: z.uuid().optional(),
  systemCheck: z.string().min(1).max(120).optional(),
});
export const draftDefinition = z.strictObject({
  ruleVersion: z.literal(2).optional(),
  version: z.literal(2),
  title: z.string().trim().max(160),
  prompt: z.string().trim().max(12000),
  controls: z.boolean(),
  metrics: z.array(mixedDefinition.shape.metrics.element).max(21),
  formulas: mixedDefinition.shape.formulas,
});
export type Settings = z.infer<typeof settings>;
export type Fact = Settings["facts"][number];
export type TemplateMeta = {
  submissionMode?: Settings["submissionMode"];
  firstDay?: number;
  lastDay?: number;
  originalLanguage?: Settings["originalLanguage"];
  templateVersion?: string;
  archive?: Settings["archive"];
  archiveError?: string;
  draft?: boolean;
  pendingRelease?: boolean;
  issueDay?: number;
  suggestedDue?: string;
};
export type CatalogSpec = Spec &
  TemplateMeta & { facts?: Fact[]; systemCheck?: string };
export function submissionMode(
  spec: Pick<CatalogSpec, "id" | "submissionMode">,
) {
  return (
    spec.submissionMode ?? (spec.id === "aventa-v1" ? "single_pdf" : "fields")
  );
}
export const releaseGate =
  "Выдача откроется после подключения сохранённых данных вариантов.";
export function eligibility(
  t: TemplateMeta & { worldDay?: number; personnelVersion?: number },
  day: number,
  personnel: number,
  origin?: string,
  locale = "ru",
) {
  const errors: string[] = [];
  if (t.draft) errors.push("Сначала завершите черновик");
  if (t.archiveError) {
    const day = t.archiveError.match(/за день (\d+)/)?.[1];
    errors.push(
      day && origin && t.archive === "labor"
        ? "Нет данных архива за " + courseDate(origin, Number(day))
        : t.archiveError,
    );
  }
  if ((t.personnelVersion ?? 0) > personnel)
    errors.push("Нужна группа с кадровыми изменениями");
  const required = Math.max(t.worldDay ?? 1, t.lastDay ?? 1);
  if (required > day)
    errors.push(
      origin
        ? (locale === "en"
            ? "Data available from "
            : locale === "zh"
              ? "数据开放日期 "
              : "Данные доступны с ") +
            calendarLabel(courseDate(origin, required), locale)
        : "Данные доступны с дня " + required,
    );
  return errors;
}
export function languageLabel(
  language: NonNullable<TemplateMeta["originalLanguage"]>,
  locale: string,
) {
  const names = {
    ru: ["Русский", "Russian", "俄语"],
    en: ["Английский", "English", "英语"],
    zh: ["Китайский", "Chinese", "中文"],
  };
  const i = locale === "en" ? 1 : locale === "zh" ? 2 : 0;
  return (
    ["Язык оригинала", "Original language", "原文语言"][i] +
    " · " +
    names[language][i]
  );
}
