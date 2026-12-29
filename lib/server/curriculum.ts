import type { PoolClient } from "pg";
import { z } from "zod";
import { catalogue } from "./homework-catalog";
import { createHash, randomUUID } from "node:crypto";
import { groupSQL, release, ReleaseError } from "./homework-release";
import { StudyError } from "./study";
import {
  expired,
  stepSchema,
  checkPlan,
  type Course,
  type Group,
} from "../curriculum";
const actions = z.object({
  group: z.uuid(),
  revision: z.int().nonnegative(),
  action: z.enum([
    "save",
    "activate",
    "pause",
    "resume",
    "retry",
    "skip",
    "release",
  ]),
  key: z.uuid().optional(),
  expectedDay: z.int().optional(),
  steps: z.array(stepSchema).max(100).optional(),
});
export { groupSQL };
async function getPlan(c: PoolClient, id: string): Promise<Course> {
  return (
    (
      await c.query(
        "select phase,revision,steps from course_plans where group_id=$1",
        [id],
      )
    ).rows[0] ?? { phase: "draft", revision: 0, steps: [] }
  );
}
async function reserved(c: PoolClient, id: string) {
  return (
    await c.query(
      "select template||'/'||(due_at at time zone 'Europe/Moscow')::date::text as slot from homework where group_id=$1",
      [id],
    )
  ).rows.map((r) => r.slot as string);
}
export async function readPlan(
  c: PoolClient,
  user: string,
  id: string | null,
  locale = "ru",
) {
  const groups: Group[] = (
    await c.query(groupSQL + " order by g.created_at desc", [user])
  ).rows;
  const group = id ? groups.find((g) => g.id === id) : groups[0];
  if (!group) {
    if (id) throw new StudyError(403, "Группа недоступна");
    return { groups };
  }
  const bank = (await catalogue(c, user, locale)).map((t) => {
    const {
      id,
      title,
      worldDay,
      personnelVersion,
      party,
      templateVersion,
      submissionMode,
      firstDay,
      lastDay,
      archiveError,
      issueDay,
      suggestedDue,
      pendingRelease,
      originalLanguage,
    } = t;
    return {
      id,
      title,
      worldDay,
      personnelVersion,
      party,
      templateVersion,
      submissionMode,
      firstDay,
      lastDay,
      archiveError,
      issueDay,
      suggestedDue,
      pendingRelease,
      originalLanguage,
    };
  });
  return {
    groups,
    group,
    bank,
    plan: await getPlan(c, group.id),
    taken: await reserved(c, group.id),
    events: (
      await c.query(
        "select day,message,happened from course_plan_events where group_id=$1 order by happened desc",
        [group.id],
      )
    ).rows,
  };
}
function fail(message: string): never {
  throw new StudyError(409, message);
}
export async function runPlan(
  c: PoolClient,
  user: string,
  input: unknown,
  advance?: string,
) {
  const parsed = actions.safeParse(input);
  if (!advance && !parsed.success)
    throw new StudyError(400, "Проверьте сроки, дни, оценки и поля заданий");
  const cmd = parsed.data;
  const id = advance ?? cmd!.group;
  // All triggers serialize on the same group lock as the study clock.
  const group: Group = (
    await c.query(groupSQL + " and g.id=$2 for update of g", [user, id])
  ).rows[0];
  if (!group) throw new StudyError(403, "Группа недоступна");
  if (
    cmd?.expectedDay !== undefined &&
    cmd.expectedDay !== group.day &&
    cmd.action !== "save"
  )
    fail("Учебный день изменился. Обновите план перед продолжением");
  const plan = await getPlan(c, group.id);
  if (advance && plan.phase !== "active") return;
  if (!advance && cmd!.revision !== plan.revision)
    fail("План изменился. Обновите страницу");
  const bank = await catalogue(c, user);
  const messages: string[] = [];
  let released = false;
  const step = plan.steps.find((s) => s.key === cmd?.key);
  const action = advance ? "advance" : cmd!.action;
  if (action === "save") {
    if (plan.phase === "active") fail("Приостановите план перед изменением");
    if (!cmd?.steps) fail("Нет списка шагов");
    const rows = cmd.steps;
    if (new Set(rows.map((r) => r.key)).size !== rows.length)
      fail("Повтор шага");
    const fixed = plan.steps.filter((s) => s.work || s.skipped);
    if (fixed.some((s) => !rows.some((r) => r.key === s.key)))
      fail("Нельзя удалить опубликованный или пропущенный шаг");
    plan.steps = rows.map((r) => fixed.find((s) => s.key === r.key) ?? r);
    messages.push("Сохранён план · шагов " + rows.length);
  } else if (action === "pause") {
    if (plan.phase !== "active") fail("План не активен");
    plan.phase = "paused";
    messages.push("Автовыдача приостановлена");
  } else if (action === "skip") {
    if (!step || step.work || step.skipped) fail("Шаг недоступен");
    if (plan.steps.some((s) => !s.skipped && s.after === step.key))
      fail("Сначала снимите зависимости от этого шага");
    step.skipped = true;
    messages.push(
      "Пропущено · " + bank.find((t) => t.id === step.template)?.title,
    );
  } else {
    if (action === "activate" || action === "resume") {
      if (plan.phase !== (action === "resume" ? "paused" : "draft"))
        fail("Статус плана изменился");
      if (!plan.steps.length) fail("Добавьте задание");
      plan.phase = "active";
      messages.push(
        action === "activate" ? "План активирован" : "Автовыдача возобновлена",
      );
    }
    if (action === "retry") {
      if (plan.phase !== "active") fail("План не активен");
      messages.push("Повторная проверка расписания");
    }
    if (
      action === "release" &&
      (!step || step.work || step.skipped || plan.phase === "draft")
    )
      fail("Выберите ожидающее задание активированного плана");
    const issues = checkPlan(group, bank, plan.steps, await reserved(c, id));
    if (action === "activate" || action === "resume") {
      const i = issues.findIndex((e) => e.some((x) => x !== expired));
      if (i >= 0) fail("Шаг " + (i + 1) + ". " + issues[i].join(". "));
    }
    const ordered = [...plan.steps.entries()].sort(
      ([, a], [, b]) => a.day - b.day || a.key.localeCompare(b.key),
    );
    // A prerequisite on the same day must be processed before its dependent.
    const pending = new Map(ordered.map((pair) => [pair[1].key, pair]));
    function schedule(key: string) {
      const pair = pending.get(key);
      if (!pair) return;
      pending.delete(key);
      const after = pair[1].after;
      if (after) schedule(after);
      queue.push(pair);
    }
    const queue: typeof ordered = [];
    for (const [, s] of ordered) schedule(s.key);
    for (const [i, s] of queue) {
      const manual = action === "release";
      if (
        s.work ||
        s.skipped ||
        (manual ? s.key !== step?.key : s.day > group.day)
      )
        continue;
      const task = bank.find((t) => t.id === s.template);
      const previous = plan.steps.find((p) => p.key === s.after);
      const problem =
        issues[i][0] ??
        ((task?.worldDay ?? 1) > group.day
          ? "Данные ещё не открыты"
          : s.after && !previous?.work
            ? "Сначала выдайте предыдущее задание"
            : null);
      if (problem) {
        if (manual) fail(problem);
        messages.push("Шаг " + (i + 1) + " не выдан. " + problem);
        continue;
      }
      try {
        const command = {
          group: id,
          template: s.template,
          templateVersion: task!.templateVersion,
          due: s.due,
          note: s.note,
        };
        const hash = createHash("sha256")
          .update(JSON.stringify([command, s.key]))
          .digest("hex");
        const work = await release(
          c,
          user,
          group,
          task!,
          command,
          randomUUID(),
          hash,
          undefined,
          s,
          previous?.work,
        );
        s.work = work.id;
        released = true;
      } catch (e) {
        if (!(e instanceof ReleaseError) || manual) throw e;
        messages.push("Шаг " + (i + 1) + " не выдан. " + e.message);
        continue;
      }
      messages.push(
        (manual ? "Выдано вручную" : "Выдано автоматически") +
          " · " +
          task!.title +
          " · до " +
          s.due,
      );
    }
  }
  if (!messages.length) return;
  if (advance && !released) {
    const last = (
      await c.query(
        "select message from course_plan_events where group_id=$1 order by happened desc limit $2",
        [id, messages.length],
      )
    ).rows;
    if (messages.every((m) => last.some((r) => r.message === m))) return;
  }
  await c.query(
    `insert into course_plans(group_id,phase,steps,revision) values($1,$2,$3,1) on conflict(group_id) do update set phase=excluded.phase,steps=excluded.steps,revision=course_plans.revision+1`,
    [id, plan.phase, JSON.stringify(plan.steps)],
  );
  await c.query(
    "insert into course_plan_events(group_id,actor,day,message) select $1,$2,$3,unnest($4::text[])",
    [id, user, group.day, messages],
  );
}
