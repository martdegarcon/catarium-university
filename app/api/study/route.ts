import { sameOrigin } from "@/lib/server/release-http";
import { releaseTransaction } from "@/lib/server/homework-release";
import { runPlan } from "@/lib/server/curriculum";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/server/auth";
import { db, transaction } from "@/lib/server/db";
import {
  roleOf,
  studentGroups,
  studyContext,
  enroll,
  createGroup,
  groupDay,
  groupOrigin,
  StudyError,
  previewCookie,
  today,
} from "@/lib/server/study";

async function handle(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user.id)
    return NextResponse.json({ error: "Войдите в систему" }, { status: 401 });
  const id = session.user.id;
  try {
    if (request.method === "GET") {
      const ctx = await studyContext(id);
      if (ctx.role === "student") {
        const rows = await studentGroups(id);
        return NextResponse.json(
          { ...ctx, assignments: rows },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      }
      const { rows: groups } = await db().query(
        `select g.id,g.name,g.personnel_version,${groupDay} as news_day,g.term,t.ends<${today} as closed,
 ${groupOrigin}::text as origin,t.ends::text as ends,
 case when t.ends>=${today} then g.invite_code end as code,
 coalesce(json_agg(json_build_object('login',u.login,'variant',a.variant_no,'assignment',a.id)
 order by a.variant_no) filter(where a.id is not null),'[]'::json) as students
 from study_groups g join study_terms t on t.id=g.term
 left join study_assignments a on a.group_id=g.id left join users u on u.id=a.student_id
 where g.teacher_id=$1 group by g.id,t.starts,t.ends order by g.created_at desc`,
        [id],
      );
      return NextResponse.json(
        { ...ctx, groups },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      throw new StudyError(415, "Неверный формат");
    const body = await request.json().catch(() => null);
    const role = await roleOf(id);
    if (role === "student" && body?.action === "join") {
      const variant = await transaction((c) => enroll(c, id, body.code));
      return NextResponse.json(
        { variant },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (role !== "teacher")
      throw new StudyError(403, "Доступ только для преподавателя");
    if (body?.action === "create") {
      const group = await transaction((c) =>
        createGroup(
          c,
          id,
          typeof body.name === "string" ? body.name.trim() : "",
        ),
      );
      return NextResponse.json({ group });
    }
    if (body?.action === "preview") {
      if (
        body.assignment !== null &&
        !(
          await db().query(
            "select 1 from study_assignments a join study_groups g on g.id=a.group_id where g.teacher_id=$1 and a.id::text=$2",
            [id, body.assignment],
          )
        ).rowCount
      )
        throw new StudyError(403, "Нет доступа к варианту");
      const response = NextResponse.json(
        { ok: true },
        { headers: { "Cache-Control": "private, no-store" } },
      );
      response.cookies.set(previewCookie, body.assignment ?? "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NEXTAUTH_URL?.startsWith("https:"),
        maxAge: body.assignment ? 3600 : 0,
      });
      return response;
    }
    if (body?.action === "advance") {
      if (!sameOrigin(request)) throw new StudyError(403, "Нет доступа");
      const { day, target, group } = body;
      if (
        !Number.isInteger(day) ||
        !Number.isInteger(target) ||
        day < 1 ||
        target <= day ||
        target > 180
      )
        throw new StudyError(
          400,
          "Выберите следующий день в пределах семестра",
        );
      const result = await releaseTransaction(async (c) => {
        const locked = await c.query(
          `select g.id from study_groups g join study_terms t on t.id=g.term where g.id::text=$1 and g.teacher_id=$2 and ${groupDay}=$3 for update of g`,
          [group, id, day],
        );
        if (!locked.rowCount)
          throw new StudyError(409, "День изменён или группа недоступна");
        const stop = (
          await c.query(
            "select day from campus.controls where group_id=$1 and day>=$2 and day<$3 and hold order by day limit 1",
            [group, day, target],
          )
        ).rows[0];
        if (stop)
          throw new StudyError(
            409,
            "Установлена остановка после дня " +
              stop.day +
              ". Снимите её в управлении событиями.",
          );
        const changed = await c.query(
          `update study_groups g set news_day=$3 from study_terms t where g.id::text=$1 and g.teacher_id=$2 and ${groupDay}=$4 and g.term=t.id and t.ends>=${today}`,
          [group, id, target, day],
        );
        if (changed.rowCount) await runPlan(c, id, null, group);
        return changed;
      });
      if (!result.rowCount)
        throw new StudyError(
          409,
          "День уже изменён или группа недоступна. Обновите страницу.",
        );
      return NextResponse.json(
        { ok: true },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    throw new StudyError(400, "Недоступное действие");
  } catch (e) {
    if (e instanceof StudyError)
      return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(
      "Study request failed",
      e instanceof Error ? e.message : "unknown",
    );
    return NextResponse.json(
      { error: "Не удалось сохранить данные. Попробуйте ещё раз." },
      { status: 500 },
    );
  }
}
export { handle as GET, handle as POST };
