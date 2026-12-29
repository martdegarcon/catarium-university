import { courseDate } from "./course-calendar";
export const expired = "Срок прошёл. Укажите новую дату";
import {
  eligibility,
  releaseGate,
  type TemplateMeta,
} from "./homework-catalog";
import { z } from "zod";
export const stepSchema = z.object({
  key: z.uuid(),
  template: z.string().min(1).max(120),
  day: z.int().min(1).max(180),
  due: z.union([z.literal(""), z.iso.date()]),
  optional: z.boolean(),
  after: z.uuid().nullable(),
  min: z.int().min(0).max(10).nullable(),
  note: z.string().trim().max(2000),
});
export type Step = z.infer<typeof stepSchema>;
export type Entry = Step & { work?: string; skipped?: boolean };
export type Course = {
  phase: "draft" | "active" | "paused";
  revision: number;
  steps: Entry[];
};
export type Group = {
  id: string;
  name: string;
  term: string;
  day: number;
  version: number;
  origin?: string;
  start: string;
  end: string;
  today: string;
};
export type Template = TemplateMeta & {
  id: string;
  title: string;
  worldDay?: number;
  personnelVersion?: number;
  party?: string;
};
export function checkPlan(
  group: Group,
  bank: Template[],
  steps: Entry[],
  taken: string[],
  locale = "ru",
) {
  const keys = new Set<string>(),
    slots = new Set(taken);
  return steps.map((s) => {
    const errors: string[] = [];
    const template = bank.find((t) => t.id === s.template);
    const prev = steps.find((p) => p.key === s.after);
    if (keys.has(s.key)) errors.push("Повтор шага");
    if (!s.work && !s.skipped) {
      const origin = group.origin ?? group.start;
      const issue =
        Number.isInteger(s.day) && s.day >= 1 && s.day <= 180
          ? courseDate(origin, s.day)
          : "";
      if (!issue || issue > group.end)
        errors.push("Выберите дату выдачи в пределах курса");
      if (!template) errors.push("Задание недоступно");
      if (template) {
        if (issue)
          errors.push(
            ...eligibility(template, s.day, group.version, origin, locale),
          );
        if (template.pendingRelease) errors.push(releaseGate);
      }
      if (!s.due) errors.push("Выберите срок сдачи");
      else if (s.due < group.start || s.due > group.end)
        errors.push("Срок сдачи должен быть в пределах семестра");
      else if (group.origin && s.due < issue)
        errors.push("Срок сдачи не может быть раньше выдачи");
      if (s.due && s.due < group.today) errors.push(expired);
      if (s.after && (!prev || prev.skipped || !keys.has(s.after)))
        errors.push(
          "Выберите работу выше по списку или откройте задание всей группе в дату выдачи",
        );
      if (prev && prev.day > s.day)
        errors.push(
          "Работа, которую нужно выдать первой, запланирована на более позднюю дату",
        );
      if (s.min !== null && (!prev || prev.due > s.due))
        errors.push(
          "Срок сдачи предыдущей работы должен быть не позже срока этой работы",
        );
      const slot = s.template + "/" + s.due;
      if (slots.has(slot)) errors.push("Этот шаблон на эту дату уже назначен");
      slots.add(slot);
    }
    keys.add(s.key);
    return errors;
  });
}
