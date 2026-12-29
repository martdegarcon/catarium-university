import { randomUUID } from "node:crypto";
import { startScenario } from "@/lib/server/scenario-preview";
import { builtinId, ScenarioError } from "@/lib/server/scenario-rules";
import { sameOrigin } from "@/lib/server/release-http";
import { crises, crisisAt } from "@/lib/server/crisis";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { db, transaction } from "@/lib/server/db";
import {
  studyContext,
  groupOrigin,
  groupDay,
  StudyError,
  today,
} from "@/lib/server/study";
const day = z.int().min(1).max(180);
const input = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("economic_crisis"),
    group: z.uuid(),
    day,
    assignmentId: z.union([z.uuid(), z.literal("group")]),
    requestId: z.uuid().optional(),
    inputRevision: z.string().min(1).max(512).optional(),
    previewId: z.string().regex(/^[a-f0-9]{64}$/),
    locale: z.enum(["ru", "en", "zh"]),
  }),
  z.object({
    action: z.literal("configure"),
    group: z.uuid(),
    day,
    revision: z.int().nonnegative(),
    note: z.string().trim().max(1200),
    hold: z.boolean(),
    poll: z.enum(["off", "open", "closed"]),
  }),
  z.object({
    action: z.literal("vote"),
    day,
    choice: z.int().min(1).max(2),
    revision: z.int().positive(),
  }),
]);
const send = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const counts = `select day,count(*) filter(where choice=1)::int as first,count(*) filter(where choice=2)::int as second from campus.votes where group_id=$1 group by day`;
function paramsLocale(request: Request) {
  const l = new URL(request.url).searchParams.get("locale");
  return l === "en" || l === "zh" ? l : "ru";
}
async function handle(request: Request) {
  const id = (await getServerSession(authOptions))?.user.id;
  if (!id) return send({ error: "Войдите в систему" }, 401);
  try {
    const { role, active } = await studyContext(id);
    const params = new URL(request.url).searchParams;
    if (request.method === "GET") {
      if (params.has("group")) {
        const group = params.get("group");
        if (role !== "teacher" || !z.uuid().safeParse(group).success)
          return send({ error: "Нет доступа" }, 403);
        const info = (
          await db().query(
            `select ${groupOrigin}::text as origin,${groupDay} as news_day,least(180,t.ends-${groupOrigin}+1) as last,t.ends<${today} closed from study_groups g join study_terms t on t.id=g.term where g.id=$1 and g.teacher_id=$2`,
            [group, id],
          )
        ).rows[0];
        if (!info) return send({ error: "Нет доступа к группе" }, 403);
        const events = (
          await db().query(
            `select n.id as day,n.story,n.tags[1] company,n.ministry_name ministry,split_part(n.labor_title,' · ',2) project,n.evidence,n.question,
 r.profit_delta,r.pay_delta,r.reason,p.party,p.statement,
 coalesce(c.note,'') note,coalesce(c.hold,false) as hold,coalesce(c.poll,'off') poll,coalesce(c.revision,0) revision,
 coalesce(v.first,0) as first,coalesce(v.second,0) as second
 from campus.editions n left join campus.results r on r.day=n.id and r.language=n.language
 left join campus.responses p on p.day=n.id and p.language=n.language
 left join campus.controls c on c.group_id=$1 and c.day=n.id left join (${counts}) v on v.day=n.id
 where n.language=$2 order by n.id`,
            [group, paramsLocale(request)],
          )
        ).rows;
        const crisis = crisisAt(
          await crises(group!, info.news_day),
          info.news_day,
        );
        return send({ ...info, events, crisis });
      }
      if (params.has("index")) {
        if (!active) return send([]);
        const locale = params.get("locale");
        const rows = await db().query(
          `select c.day,c.poll,c.note<>'' as annotated,n.title,m.choice is not null as voted from campus.controls c join campus.editions n on n.id=c.day and n.language=$4 left join campus.votes m on m.group_id=c.group_id and m.day=c.day and m.assignment_id=$3 where c.group_id=$1 and c.day<=$2 and (c.note<>'' or c.poll<>'off') order by (c.poll='open') desc,c.day desc`,
          [
            active.group_id,
            active.news_day,
            active.id,
            locale === "en" || locale === "zh" ? locale : "ru",
          ],
        );
        return send(rows.rows);
      }
      const n = Number(params.get("day"));
      if (!active || !day.safeParse(n).success || n > active.news_day)
        return send({ error: "Нет события" }, 404);
      const data = (
        await db().query(
          `select c.note,c.poll,c.revision,m.choice,case when c.poll='closed' then coalesce(v.first,0) end as first,case when c.poll='closed' then coalesce(v.second,0) end as second from campus.controls c left join campus.votes m on m.group_id=c.group_id and m.day=c.day and m.assignment_id=$3 left join (${counts}) v on v.day=c.day where c.group_id=$1 and c.day=$2`,
          [active.group_id, n, active.id],
        )
      ).rows[0];
      if (!data) return send({});
      const lang = params.get("locale");
      const options =
        data.poll === "off"
          ? []
          : (
              await db().query(
                "select party,statement from campus.responses where day between $1::int-1 and $1 and language=$2 order by day",
                [n, lang === "en" || lang === "zh" ? lang : "ru"],
              )
            ).rows;
      return send({
        ...data,
        options,
        canVote: role === "student" && data.poll === "open",
      });
    }
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      return send({ error: "Нужен JSON" }, 415);
    const result = input.safeParse(await request.json().catch(() => null));
    if (!result.success)
      return send({ error: "Проверьте параметры события" }, 400);
    const data = result.data;
    if (data.action === "vote") {
      if (role !== "student" || !active || data.day > active.news_day)
        return send({ error: "Нет доступа" }, 403);
      await transaction(async (c) => {
        const available = await c.query(
          "select 1 from campus.controls where group_id=$1 and day=$2 and poll='open' and revision=$3 for share",
          [active.group_id, data.day, data.revision],
        );
        if (!available.rowCount)
          throw new StudyError(409, "Голосование изменилось или завершено");
        await c.query(
          "insert into campus.votes(group_id,day,assignment_id,choice) values($1,$2,$3,$4) on conflict(group_id,day,assignment_id) do update set choice=excluded.choice",
          [active.group_id, data.day, active.id, data.choice],
        );
      });
      return send({ ok: true });
    }
    if (role !== "teacher") return send({ error: "Нет доступа" }, 403);
    if (data.action === "economic_crisis") {
      if (!sameOrigin(request))
        throw new ScenarioError("DENIED", "origin", 403);
      const result = await transaction((c) =>
        startScenario(
          c,
          id,
          {
            groupId: data.group,
            versionId: builtinId,
            startDay: data.day,
            locale: data.locale,
            assignmentId: data.assignmentId,
            previewId: data.previewId,
            requestId: data.requestId ?? randomUUID(),
            inputRevision: data.inputRevision ?? "legacy",
          },
          !data.inputRevision,
        ),
      );
      return send({ ok: true, ...result.data });
    }
    await transaction(async (c) => {
      const g = (
        await c.query(
          `select ${groupDay} as news_day from study_groups g join study_terms t on t.id=g.term where g.id=$1 and g.teacher_id=$2 and t.ends>=${today} for update of g`,
          [data.group, id],
        )
      ).rows[0];
      if (!g) throw new StudyError(403, "Группа недоступна");
      if (data.hold && (data.day < g.news_day || data.day === 180))
        throw new StudyError(
          400,
          "Остановка доступна с текущего дня до дня 179",
        );
      const old = (
        await c.query(
          "select revision,poll from campus.controls where group_id=$1 and day=$2 for update",
          [data.group, data.day],
        )
      ).rows[0];
      if ((old?.revision ?? 0) !== data.revision)
        throw new StudyError(409, "Настройки изменились. Обновите панель.");
      if (
        (data.day % 4 !== 0 && data.poll !== "off") ||
        (data.poll === "closed" && !["open", "closed"].includes(old?.poll)) ||
        (data.poll === "off" && old && old.poll !== "off")
      )
        throw new StudyError(
          400,
          "Голосование можно открыть или завершить в день итогов",
        );
      await c.query(
        `insert into campus.controls(group_id,day,note,hold,poll) values($1,$2,$3,$4,$5) on conflict(group_id,day) do update set note=excluded.note,hold=excluded.hold,poll=excluded.poll,revision=campus.controls.revision+1`,
        [data.group, data.day, data.note, data.hold, data.poll],
      );
    });
    return send({ ok: true });
  } catch (e) {
    if (e instanceof ScenarioError)
      return send(e.response(paramsLocale(request), randomUUID()), e.status);
    if (e instanceof StudyError) return send({ error: e.message }, e.status);
    console.error("Events", e instanceof Error ? e.message : "unknown");
    return send({ error: "Ошибка управления событиями" }, 500);
  }
}
export { handle as GET, handle as POST };
