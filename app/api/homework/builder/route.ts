import { RuleError, validateScope } from "@/lib/server/metric-rules";
import { courseDate } from "@/lib/course-calendar";
import { draftDefinition, settings } from "@/lib/homework-catalog";
import {
  archiveGaps,
  missingArchive,
  systemCheck,
} from "@/lib/server/homework-catalog";

import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import {
  roleOf,
  groupDay,
  groupOrigin,
  StudyError,
  today,
} from "@/lib/server/study";
import {
  isResearch,
  definition,
  mixedDefinition,
  tableName,
  tablesFor,
} from "@/lib/homework-builder";
import { freeze, prepare, resolver } from "@/lib/server/mixed";
import { columns } from "@/lib/server/builder-data";

import { cabinet } from "@/lib/server/personnel";
import { semesterVariant } from "@/lib/server/semester-variant";
import type { Person, Country } from "@/lib/server/politics-snapshot";
function inputPath(input: unknown) {
  const schema =
    (input as { version?: number } | null)?.version === 1
      ? definition
      : draftDefinition;
  const issue = schema.safeParse(input).error?.issues[0];
  if (!issue) return "body";
  const key = issue.code === "unrecognized_keys" ? issue.keys[0] : undefined;
  return ["definition", ...issue.path, ...(key ? [key] : [])].join(".");
}
const request = z.intersection(
  z.object({ group: z.uuid(), previewDay: z.int().min(1).max(180).optional() }),
  z.discriminatedUnion("action", [
    z.object({
      action: z.literal("columns"),
      source: tableName,
    }),
    z.object({
      action: z.enum(["preview", "save", "draft"]),
      catalog: settings.optional(),
      definition: z.union([definition, draftDefinition]),
    }),
  ]),
);
const send = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(req: Request) {
  try {
    const user = (await getServerSession(authOptions))?.user.id;
    if (!user || (await roleOf(user)) !== "teacher")
      return send({ error: "Нет доступа" }, 403);
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      return send({ error: "Ожидается JSON" }, 415);
    const body = await req.json().catch(() => null);
    const parsed = request.safeParse(body);
    if (!parsed.success)
      return send(
        {
          error: "Проверьте название, текст задания и условия показателей.",
          path: inputPath(body?.definition),
        },
        400,
      );
    const data = parsed.data;
    const {
      rows: [group],
    } = await db().query<{
      snapshot: Country;
      origin: string;
      news_day: number;
      personnel_version: number;
      course_version: number;
    }>(
      `select ${groupDay} as news_day,${groupOrigin}::text as origin,g.personnel_version,g.course_version,t.snapshot from study_terms t join study_groups g on g.term=t.id where g.id=$1 and g.teacher_id=$2 and t.ends>=${today}`,
      [data.group, user],
    );
    if (!group) return send({ error: "Нет доступа к группе" }, 403);
    if (
      data.action === "save" &&
      data.previewDay !== undefined &&
      data.previewDay !== group.news_day
    )
      return send(
        {
          error:
            "Учебный день изменился. Повторите проверку расчётов перед сохранением.",
        },
        409,
      );
    // Each save is append-only. Private facts belong to the teacher definition only.
    const meta = data.action === "columns" ? undefined : data.catalog;
    const selectedDay = meta?.lastDay ?? group.news_day;
    const day = Math.min(group.news_day, selectedDay);
    const stamp = {
      worldDay: day,
      personnelVersion: group.personnel_version,
    };
    const reference = cabinet(group.snapshot.people, stamp);
    const country = {
      ...group.snapshot,
      people: reference.people,
    };
    if (data.action === "columns") {
      const dataset = await freeze(
        [data.source],
        group.news_day,
        "ru",
        data.group,
      );
      const rows = resolver(
        country,
        country.people,
        dataset,
        reference.history,
      )(data.source);
      if (!rows.length)
        return send(
          {
            error:
              data.source === "transfers"
                ? group.personnel_version === 1
                  ? "Первое назначение появится на 8-й учебный день"
                  : "В группе постоянный состав правительства. Выберите другую таблицу."
                : data.source === "discussions"
                  ? "Первый завершённый протокол появится на 4-й учебный день"
                  : data.source === "speeches" || data.source === "storyLinks"
                    ? "Первое выступление появится на 3-й учебный день"
                    : data.source === "results"
                      ? "Первые итоги появятся на 4-й учебный день"
                      : data.source === "responses"
                        ? "Первые заявления появятся на 3-й учебный день"
                        : "В источнике нет данных",
          },
          400,
        );
      return send({
        day: group.news_day,
        cols: columns(rows),
        size: rows.length,
        shared: !!dataset[data.source] && !dataset.economyV1,
      });
    }
    const input = data.definition;
    const draft = data.action === "draft";
    if (draft && !meta)
      return send({ error: "Укажите параметры черновика" }, 400);
    if (meta?.draftId) {
      const owned = await db().query(
        "select 1 from homework_templates where teacher_id=$1 and id=$2 and spec->>'draft'='true'",
        [user, meta.draftId],
      );
      if (!owned.rowCount) return send({ error: "Черновик не найден" }, 404);
    }
    if (meta && meta.firstDay > meta.lastDay)
      return send({ error: "Начало периода позже его окончания" }, 422);
    const inherited = meta?.systemCheck
      ? systemCheck(meta.systemCheck, meta.originalLanguage)
      : undefined;
    if (meta?.systemCheck && !inherited)
      return send({ error: "Исходная проверка недоступна" }, 422);
    if (inherited && meta && (inherited.worldDay ?? 1) > meta.lastDay)
      return send(
        { error: "Период заканчивается до открытия данных исходной проверки" },
        422,
      );
    if (inherited && input.metrics.length)
      return send(
        { error: "Сначала уберите показатели исходного задания" },
        422,
      );
    const policy = meta
      ? {
          submissionMode: meta.submissionMode,
          originalLanguage: meta.originalLanguage,
          firstDay: meta.firstDay,
          lastDay: meta.lastDay,
          worldDay: meta.lastDay,
          archive: meta.archive,
          pendingRelease: true,
          draft,
        }
      : { submissionMode: "fields", pendingRelease: true };
    const storedDefinition = (value: typeof input) =>
      meta ? { ...value, catalog: meta } : value;
    if (!draft) {
      if (!input.title || !input.prompt)
        return send({ error: "Заполните название и условие задания" }, 422);
      if (meta?.facts.some((f) => !f.statement || !f.source || !f.explanation))
        return send(
          {
            error:
              "Укажите утверждение, источник и пояснение для каждого факта",
          },
          422,
        );
      if (
        !input.metrics.length &&
        !meta?.facts.length &&
        !inherited?.fields.length
      )
        return send(
          {
            error:
              "Добавьте показатель или факт для проверки. Незавершённую работу можно сохранить как черновик.",
          },
          422,
        );
      if (
        input.metrics.length &&
        input.version === 2 &&
        !mixedDefinition.safeParse(input).success
      )
        return send({ error: "Проверьте показатели и формулы" }, 422);
      if (!input.metrics.length && input.version === 2 && input.formulas.length)
        return send({ error: "Формуле нужны показатели" }, 422);
      if (meta?.archive) {
        const gap = missingArchive(
          await archiveGaps(db()),
          meta.archive,
          meta.firstDay,
          meta.lastDay,
        );
        if (gap) return send({ error: gap }, 422);
      }
    }
    if (draft || !input.metrics.length) {
      if (data.action === "preview")
        return send({
          day: group.news_day,
          labels: [],
          reference: [],
          variants: [],
          unique: 0,
        });
      const spec = {
        ...policy,
        title: input.title,
        prompt: input.prompt,
        fields: inherited?.fields ?? [],
        personnelVersion: inherited?.personnelVersion,
      };
      const {
        rows: [saved],
      } = await db().query(
        "insert into homework_templates(teacher_id,definition,spec) values ($1,$2,$3) returning id",
        [
          user,
          storedDefinition({
            ...input,
            controls: input.metrics.length > 0 && input.controls,
          }),
          spec,
        ],
      );
      return send({ id: saved.id, draft, ready: !draft });
    }
    if (selectedDay > group.news_day)
      return send(
        {
          error:
            "Расчётные данные за этот день ещё не открыты. Сохраните черновик.",
        },
        422,
      );

    const d = {
      title: input.title,
      prompt: input.prompt,
      controls: input.controls,
      version: 2 as const,
      ruleVersion: 2 as const,
      metrics:
        input.version === 1
          ? input.metrics.map((m) => ({ ...m, source: input.source }))
          : input.metrics,
      formulas: input.version === 1 ? [] : input.formulas,
    };
    validateScope(d, courseDate(group.origin, day).slice(0, 7));
    const dataset = await freeze(tablesFor(d), day, "ru", data.group);
    const { spec, measure } = prepare(d, country, dataset, reference.history);
    if (!measure) throw Error("Missing calculation rules");
    if (data.action === "save") {
      const {
        rows: [template],
      } = await db().query(
        "insert into homework_templates(teacher_id,definition,spec,dataset) values($1,$2,$3,$4) returning id",
        [
          user,
          storedDefinition(d),
          {
            ...(tablesFor(d).some(isResearch)
              ? { ...spec, ...stamp, researchVersion: 1 }
              : tablesFor(d).some((n) =>
                    ["people", "partyMembers", "ministryMembers"].includes(n),
                  ) && group.personnel_version === 1
                ? { ...spec, ...stamp }
                : spec),
            ...policy,
            worldDay: day,
          },
          dataset ? JSON.stringify(dataset) : null,
        ],
      );
      return send({ id: template.id, ready: true });
    }
    const { rows: students } = await db().query<{
      variant_no: number;
      changes: Person[];
      signature: string;
    }>(
      "select variant_no,changes,signature from study_assignments where group_id=$1 order by variant_no",
      [data.group],
    );
    const variants = [];
    for (const s of students) {
      // Let unrelated requests run between expensive whole-graph calculations.
      if (variants.length)
        await new Promise<void>((resolve) => setImmediate(resolve));
      const {
        country: { people },
        history,
      } = semesterVariant(
        group.snapshot,
        s,
        group.personnel_version,
        group.course_version,
      ).at(day);
      const metrics = measure(people, history, s.variant_no);
      variants.push({
        no: s.variant_no,
        answers: metrics.map((m) => m.value),
        reasons: metrics.map((m) => m.reason),
      });
    }
    const referenceMetrics = measure(country.people);
    return send({
      day: group.news_day,
      labels: spec.fields.map((f) => f.label),
      reference: referenceMetrics.map((m) => m.value),
      reasons: referenceMetrics.map((m) => m.reason),
      variants,
      unique: new Set(variants.map((v) => JSON.stringify(v.answers))).size,
    });
  } catch (e) {
    if (e instanceof RuleError)
      return send({ error: e.message, path: e.path }, 422);
    if (e instanceof StudyError) return send({ error: e.message }, e.status);
    console.error("Builder", e instanceof Error ? e.message : "error");
    return send({ error: "Не удалось обработать шаблон" }, 500);
  }
}
