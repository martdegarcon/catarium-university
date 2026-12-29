import { homeworkCard } from "@/lib/server/homework-card";
import { decisionCommand, lockAttempt } from "@/lib/server/homework-decisions";
import { savedInputs } from "@/lib/server/release-data";
import { semesterVariant } from "@/lib/server/semester-variant";
import { randomUUID } from "node:crypto";
import {
  releaseTransaction,
  recoverMissing,
} from "@/lib/server/homework-release";
import { sameOrigin, releaseHttp } from "@/lib/server/release-http";
import { submissionMode } from "@/lib/homework-catalog";
import { catalogue } from "@/lib/server/homework-catalog";
import { aventaSpec, aventaKey, aventaTask } from "@/lib/server/aventa-task";
import {
  readUpload,
  saveFiles,
  reportCommand,
} from "@/lib/server/homework-files";
import { isSourceTable } from "@/lib/my-data";
import { introCases } from "@/lib/server/intro";
import { cabinet } from "@/lib/server/personnel";
import { isResearch, tableName } from "@/lib/homework-builder";
import { prepare, resolver } from "@/lib/server/mixed";
import { columns, project } from "@/lib/server/builder-data";
import { compile } from "@/lib/server/builder";
import { exerciseText } from "@/lib/server/exercise-text";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import {
  roleOf,
  studentGroups,
  studyContext,
  groupDay,
  groupOrigin,
  StudyError,
  today,
} from "@/lib/server/study";
import { bank, legacyProperty, type Spec } from "@/lib/server/tasks";

const target = {
  work: z.uuid(),
  assignment: z.uuid(),
  attempt: z.int().nonnegative(),
  revision: z.int().nonnegative(),
};
const action = z.discriminatedUnion("action", [
  z.object({
    action: z.enum(["save", "submit"]),
    ...target,
    dataVersion: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .nullable()
      .optional(),
    keepFiles: z.array(z.uuid()).optional(),
    answers: z.array(z.string().trim().max(20)).max(24),
    evidence: z
      .array(z.object({ table: tableName, row: z.int().min(1).max(100000) }))
      .max(6)
      .default([]),
    method: z.string().trim().max(4000),
    analysis: z.string().trim().max(12000),
  }),
  z.object({
    action: z.literal("return"),
    ...target,
    requestId: z.uuid().optional(),
    grade: z.never().optional(),
    comment: z.string().trim().max(4000),
  }),
  z.object({
    action: z.literal("grade"),
    ...target,
    requestId: z.uuid().optional(),
    comment: z.string().trim().max(4000).default(""),
    grade: z.int().min(0).max(10),
  }),
]);
function fail(message: string, status = 400): never {
  throw new StudyError(status, message);
}
const denied = () => fail("Нет доступа к этой работе", 403);
const conflict = () => fail("Работа уже изменилась. Обновите страницу.", 409);
const respond = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function handle(req: Request) {
  const multipart = req.headers
    .get("content-type")
    ?.startsWith("multipart/form-data");
  let requestId: string = randomUUID();
  function uploadError(status: number, message: string) {
    const locale = new URL(req.url).searchParams.get("locale");
    const errors: Record<number, [string, string, string, string]> = {
      400: [
        "INVALID_UPLOAD",
        "file",
        "Check the form and attach one PDF up to 20 MiB.",
        "请检查表单并附上一份不超过 20 MiB 的 PDF。",
      ],
      401: ["AUTH", "session", "Sign in again.", "请重新登录。"],
      403: ["DENIED", "session", "Access denied.", "无权访问。"],
      404: ["NOT_FOUND", "work", "Assignment unavailable.", "作业不可用。"],
      409: [
        "CONFLICT",
        "revision",
        "Refresh the assignment and try again.",
        "请刷新作业后重试。",
      ],
      413: [
        "UPLOAD_LIMIT",
        "file",
        "Request exceeds 21 MiB or has no valid length.",
        "请求超出 21 MiB 或长度无效。",
      ],
      503: [
        "TEMPORARY",
        "file",
        "Upload failed. Try again.",
        "上传失败，请重试。",
      ],
    };
    const [code, path, en, zh] = errors[status] ?? errors[503];
    return respond(
      {
        code,
        path,
        requestId,
        error: locale === "zh" ? zh : locale === "en" ? en : message,
      },
      status,
    );
  }
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user.id)
      return multipart
        ? uploadError(401, "Войдите в систему")
        : respond({ error: "Войдите в систему" }, 401);
    if (session.user.role === "admin") return denied();
    const user = session.user.id;
    const teacher = (await roleOf(user)) === "teacher";
    if (req.method === "GET") {
      const params = new URL(req.url).searchParams;
      const lang = params.get("locale") ?? "ru";
      if (params.has("intro")) {
        const task = introCases.find((t) => t.spec.id === params.get("intro"));
        const group = z.uuid().safeParse(params.get("group"));
        if (!teacher || !task || !group.success) return denied();
        const {
          rows: [term],
        } = await db().query(
          "select t.snapshot,g.course_version,g.personnel_version from study_terms t join study_groups g on g.term=t.id where g.id=$1 and g.teacher_id=$2",
          [group.data, user],
        );
        if (!term) return denied();
        const { rows } = await db().query(
          "select variant_no,changes,signature from study_assignments where group_id=$1 order by variant_no",
          [group.data],
        );
        const variants = rows.map((a) => ({
          no: a.variant_no,
          answers: task.compute(
            semesterVariant(
              term.snapshot,
              a,
              term.personnel_version,
              term.course_version,
            ).at(1).country.people,
            term.snapshot,
          ),
        }));
        return respond({
          reference: task.compute(term.snapshot.people, term.snapshot),
          variants,
          unique: new Set(variants.map((v) => JSON.stringify(v.answers))).size,
          labels: exerciseText(task.spec, lang).fields.map((f) => f.label),
        });
      }
      if (params.has("work")) {
        if (!teacher) return denied();
        const work = z.uuid().safeParse(params.get("work")),
          assignment = z.uuid().safeParse(params.get("assignment"));
        if (!work.success || !assignment.success) return denied();
        const result = await homeworkCard(
          work.data,
          assignment.data,
          user,
          lang,
        );
        if (!result) return denied();
        const { row, card } = result;
        if (
          row.revision ||
          (row.payload && (lang === "ru" || row.template !== aventaTask))
        )
          return respond({ ...row.payload, card });
        const task = [...bank, legacyProperty, ...introCases].find(
          (t) => t.spec.id === row.template,
        );
        const semester = semesterVariant(
          row.snapshot,
          row,
          row.spec.personnelVersion ?? row.personnel_version,
          row.course_version,
        );
        const { country: current, history } = semester.at(
          row.spec.lastDay ?? row.spec.worldDay ?? 1,
        );
        const { people } = current;
        if (row.template === aventaTask)
          return respond({
            card,
            ...(await aventaKey(
              lang,
              row.spec.caseStart,
              row.group_id,
              semester.variant,
              current,
              semester.at,
            )),
          });
        const reference = cabinet(row.snapshot.people, row.spec);
        row.snapshot = {
          ...row.snapshot,
          people: reference.people,
        };
        let expected: (number | string)[];
        if (task) expected = task.compute(people, row.snapshot);
        else if (row.definition?.version === 2)
          expected = prepare(
            row.definition,
            row.snapshot,
            row.dataset,
            reference.history,
          ).compute(people, history, row.variant_no);
        else if (row.definition?.version === 1) {
          const rows =
            row.dataset ?? project(row.snapshot, people, row.definition.source);
          expected = compile(row.definition, columns(rows)).compute(
            rows,
            people,
          );
        } else return fail("Версия шаблона недоступна", 409);
        return respond({ expected, card });
      }
      const groups = teacher
        ? (
            await db().query(
              `select g.id,g.name,g.term,t.ends::text,t.starts::text,${groupDay} as day,g.personnel_version as version,${today}::text as today,${groupOrigin}::text as origin from study_groups g join study_terms t on t.id=g.term where g.teacher_id=$1 and t.ends>=${today} order by g.created_at desc`,
              [user],
            )
          ).rows
        : [];
      if (!teacher) await recoverMissing(user);
      const works = (
        await db().query(
          `select h.id,h.group_id,h.optional,h.template,coalesce(tv.conditions->($3::text),h.spec) spec,h.note,h.due_at,h.due_at<now() as overdue,h.published_at,g.term,g.name,
 case when hr.revision is not null then json_build_object('first',coalesce(he.manifest,hr.versions)->'first','last',coalesce(he.manifest,hr.versions)->'last','origin',coalesce(he.manifest,hr.versions)->'origin') end archive,
 coalesce(json_agg(json_build_object('assignment',a.id,'dataVersion',rv.input_version,'login',u.login,'variant',a.variant_no,'locked',l.work is not null,'unavailable',hr.revision is not null and rv.assignment_id is null,
 'paused',gap.started is not null and (gap.restored is null or h.due_at+(gap.restored-gap.started)>=now()),'history',coalesce(b.items,'[]'::json))
 order by a.variant_no) filter(where a.id is not null),'[]') as students
 from homework h join study_groups g on g.id=h.group_id
 left join study_assignments a on a.group_id=g.id
 left join homework_release hr on hr.homework_id=h.id
 left join homework_data_edition he on he.homework_id=h.id and he.version=hr.current_input
 left join template_version tv on (hr.template_id,hr.revision)=(tv.template_id,tv.revision)
 left join release_variant rv on rv.homework_id=h.id and rv.assignment_id=a.id
 left join release_gap gap on gap.homework_id=h.id and gap.assignment_id=a.id
 left join course_locks l on l.work=h.id and l.assignment=a.id
 left join users u on u.id=a.student_id
 left join lateral (select json_agg(case when $2 and r.state='draft' then json_build_object('state','draft','attempt',r.attempt)
 else ((to_jsonb(r) - 'method_points' - 'analysis_points') || jsonb_build_object('late',coalesce(r.submitted_at>h.due_at,false),'files',coalesce(
 (select json_agg(json_build_object('id',f.id,'name',f.name,'size',octet_length(f.content)) order by f.name,f.id)
 from homework_files f where f.homework_id=r.homework_id and f.assignment_id=r.assignment_id and f.attempt=r.attempt),'[]'::json)))::json end order by r.attempt desc) items from homework_attempts r where r.homework_id=h.id and r.assignment_id=a.id) b on true
 where ($2 or l.work is null) and (case when $2 then g.teacher_id else a.student_id end)=$1
 group by h.id,g.id,hr.homework_id,he.homework_id,he.version,tv.template_id,tv.revision order by h.published_at desc`,
          [user, teacher, lang === "en" || lang === "zh" ? lang : "ru"],
        )
      ).rows;
      for (const work of works) {
        const mode = submissionMode({ ...work.spec, id: work.template });
        if (
          !teacher &&
          (work.students[0]?.unavailable || work.students[0]?.paused)
        )
          work.overdue = false;
        if (!work.archive && work.template === aventaTask)
          work.spec = {
            ...work.spec,
            ...aventaSpec(lang, work.spec.caseStart),
          };
        work.spec = exerciseText(work.spec, lang);
        work.spec.submissionMode = mode;
        delete work.template;
        if (!teacher && mode === "single_pdf") work.spec.fields = [];
      }
      const ctx = await studyContext(user, false);
      return respond({
        teacher,
        groups,
        works,
        active: ctx.active?.id ?? null,
        ...(!teacher
          ? {
              enrollments: await studentGroups(user),
              login: session.user.login,
            }
          : {}),
        bank: teacher ? await catalogue(db(), user, lang, true) : [],
      });
    }
    const type = req.headers.get("content-type") ?? "";
    if (multipart && !sameOrigin(req)) return denied();
    const upload = multipart ? await readUpload(req) : null;
    if (!upload && !type.startsWith("application/json"))
      fail("Нужен JSON или форма с файлами", 415);
    const body = upload ? upload.payload : await req.json().catch(() => null);
    requestId =
      z.object({ requestId: z.uuid() }).safeParse(body).data?.requestId ??
      requestId;
    if (!upload && body?.action === "publish")
      return releaseHttp(req, user, teacher, body);
    if (!sameOrigin(req)) return denied();
    const parsed = action.safeParse(body);
    if (upload && parsed.success && !("answers" in parsed.data))
      fail("Вложения доступны только для сдачи работы");
    if (!parsed.success) fail("Проверьте заполнение полей");
    const data = parsed.data;
    if (teacher !== Object.hasOwn(data, "comment")) return denied();
    if (
      !teacher &&
      (await studyContext(user, false)).active?.id !== data.assignment
    )
      fail("Работа не найдена", 404);
    return await releaseTransaction(async (c) => {
      const {
        rows: [entry],
      } = await c.query(
        `select h.group_id,h.spec,h.template,exists(select from course_locks where work=h.id and assignment=a.id) locked from homework h join study_groups g on g.id=h.group_id join study_assignments a on a.group_id=g.id
 where h.id=$1 and a.id=$2 and not exists(select from homework_release r where r.homework_id=h.id and r.revision is not null and not exists(select from release_variant v where v.homework_id=h.id and v.assignment_id=a.id)) and (case when $3 then g.teacher_id else a.student_id end)=$4`,
        [data.work, data.assignment, teacher, user],
      );
      if (!entry) fail("Работа не найдена", 404);
      if (entry.locked) fail("Задание ещё не открыто.", 409);
      await lockAttempt(c, data.work, data.assignment, entry.group_id);
      const decision =
        "comment" in data
          ? await decisionCommand(c, user, requestId, data)
          : null;
      if (decision?.previous) return respond(decision.previous);
      const pdfOnly =
        submissionMode({ ...entry.spec, id: entry.template }) === "single_pdf";
      const report =
        pdfOnly && upload && "answers" in data
          ? await reportCommand(c, user, upload)
          : null;
      if (report?.previous) return respond(report.previous);
      const {
        rows: [last],
      } = await c.query(
        "select * from homework_attempts where homework_id=$1 and assignment_id=$2 order by attempt desc limit 1 for update",
        [data.work, data.assignment],
      );
      if (
        (last?.attempt ?? 0) !== data.attempt ||
        (last?.revision ?? 0) !== data.revision
      )
        return conflict();
      const pair = [data.work, data.assignment];
      if ("comment" in data) {
        if (last?.state !== "submitted") return conflict();
        if (data.action === "return" && !data.comment)
          fail("Укажите, что нужно доработать");
        return respond(await decision!.record());
      } else {
        if (last && !["draft", "returned"].includes(last.state))
          return conflict();
        if (pdfOnly && !report)
          fail("Прикрепите один PDF и проверьте поля формы.");
        const submit = data.action === "submit";
        const version =
          (
            await c.query(
              "select input_version from release_variant where homework_id=$1 and assignment_id=$2",
              pair,
            )
          ).rows[0]?.input_version ?? null;
        if (
          submit &&
          data.dataVersion !== undefined &&
          data.dataVersion !== version
        )
          fail(
            "Материалы обновились. Сохраните черновик и откройте свежие данные задания перед сдачей.",
            409,
          );
        const fields = pdfOnly ? [] : (entry.spec as Spec).fields;
        if (entry.spec.source || entry.spec.intro)
          data.answers = data.answers.map((answer, i) =>
            fields[i]?.digits && /^(?:n\/a|不适用)$/i.test(answer)
              ? "н/д"
              : answer,
          );
        if (
          data.answers.length !== fields.length ||
          data.answers.some((s, i) =>
            !s
              ? submit
              : !(
                  fields[i].flag
                    ? /^[01]$/
                    : (entry.spec.source || entry.spec.intro) &&
                        fields[i].digits
                      ? /^(?:-?\d{1,14}([,.]\d{1,2})?|н\/д)$/i
                      : fields[i].digits
                        ? /^\d{1,6}([,.]\d{1,2})?$/
                        : /^\d{1,6}$/
                ).test(s),
          )
        )
          fail(
            "Введите числа во все поля. Для дробных значений допустимы две цифры после запятой.",
          );
        if (!pdfOnly && submit && (!data.method || !data.analysis))
          fail("Опишите метод расчёта и выводы");
        const evidence = [];
        if (data.evidence.length) {
          if (
            entry.spec.researchVersion !== 1 ||
            data.evidence.some(
              (ref) =>
                !isSourceTable(ref.table) ||
                !isResearch(ref.table) ||
                !entry.spec.tables?.includes(ref.table),
            )
          )
            fail("Используйте только таблицы исследования из этой работы");
          if (
            new Set(data.evidence.map((e) => e.table + ":" + e.row)).size !==
            data.evidence.length
          )
            fail("Одна и та же строка указана дважды");
          const {
            rows: [record],
          } = await c.query(
            "select b.dataset,t.snapshot,a.variant_no,a.changes,a.signature,g.course_version,g.personnel_version from homework_templates b join study_assignments a on a.id=$1 join study_groups g on g.id=a.group_id join study_terms t on t.id=a.term where b.id=$2",
            [data.assignment, entry.template],
          );
          if (!record) return denied();
          Object.assign(
            record,
            await savedInputs(c, data.work, data.assignment),
          );
          const {
            country: { people },
            history,
          } = semesterVariant(
            record.snapshot,
            record,
            entry.spec.personnelVersion ?? record.personnel_version,
            record.course_version,
          ).at(entry.spec.lastDay ?? entry.spec.worldDay ?? 1);
          const get = resolver(
            record.snapshot,
            people,
            record.dataset,
            history,
            record.variant_no,
          );
          for (const ref of data.evidence) {
            const row = get(ref.table)[ref.row - 1];
            if (!row)
              fail(
                "В выгрузке нет строки № " +
                  ref.row +
                  ". Проверьте номер в первом столбце CSV.",
              );
            evidence.push({ ...ref, record: row });
          }
        }
        const attempt =
          last?.state === "draft" ? last.attempt : data.attempt + 1;
        await c.query(
          `insert into homework_attempts(homework_id,assignment_id,group_id,attempt,answers,method,analysis,state,submitted_at,evidence,data_version)
 values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,case when $9 then homework_action_time() end,$10::jsonb,$11)
 on conflict(homework_id,assignment_id,attempt) do update set revision=homework_attempts.revision+1,answers=excluded.answers,method=excluded.method,analysis=excluded.analysis,evidence=excluded.evidence,data_version=excluded.data_version,state=excluded.state,submitted_at=excluded.submitted_at where homework_attempts.state='draft'`,
          [
            ...pair,
            entry.group_id,
            attempt,
            JSON.stringify(data.answers),
            data.method,
            data.analysis,
            submit ? "submitted" : "draft",
            submit,
            JSON.stringify(evidence),
            data.dataVersion === undefined ? version : data.dataVersion,
          ],
        );
        await saveFiles(
          c,
          pair,
          last?.attempt,
          attempt,
          data.keepFiles,
          upload?.files ?? [],
          pdfOnly,
        );
        if (report)
          return respond(
            await report.record(attempt),
            last?.state === "draft" ? 200 : 201,
          );
      }
      return respond({ ok: true });
    });
  } catch (e) {
    if (multipart) {
      if (e instanceof StudyError) return uploadError(e.status, e.message);
      return uploadError(503, "Не удалось сохранить файл. Повторите попытку.");
    }
    if (e instanceof StudyError) {
      const status = e.status;
      const locale = new URL(req.url).searchParams.get("locale");
      const error =
        status !== 409
          ? e.message
          : locale === "zh"
            ? "作业状态已更改，请重新加载。"
            : locale === "en"
              ? "The assignment has changed. Reload it."
              : e.message;
      return respond(
        {
          error,
          requestId,
          code:
            status === 409
              ? "CONFLICT"
              : status === 403
                ? "DENIED"
                : status === 404
                  ? "NOT_FOUND"
                  : "INVALID_INPUT",
          path: status === 409 ? "revision" : "body",
        },
        status,
      );
    }
    console.error(
      "Homework request failed",
      e instanceof Error ? e.message : "unknown",
    );
    return respond({ error: "Не удалось обработать работу" }, 500);
  }
}
export { handle as GET, handle as POST };
