import { sameOrigin } from "@/lib/server/release-http";
import { releaseTransaction } from "@/lib/server/homework-release";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/server/auth";

import { roleOf, StudyError } from "@/lib/server/study";
import { readPlan, runPlan } from "@/lib/server/curriculum";
async function handle(req: Request) {
  try {
    const user = (await getServerSession(authOptions))?.user.id;
    if (!user || (await roleOf(user)) !== "teacher")
      throw new StudyError(403, "Только для преподавателей");
    const post = req.method === "POST";
    if (
      post &&
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      throw new StudyError(415, "Нужен JSON");
    if (post && !sameOrigin(req)) throw new StudyError(403, "Нет доступа");
    const body = post ? await req.json().catch(() => null) : null;
    const result = await releaseTransaction(async (c) => {
      if (post) await runPlan(c, user, body);
      else
        await c.query(
          "set transaction isolation level repeatable read, read only",
        );
      return readPlan(
        c,
        user,
        post ? body.group : new URL(req.url).searchParams.get("group"),
        new URL(req.url).searchParams.get("locale") ?? "ru",
      );
    });
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    if (e instanceof StudyError)
      return Response.json({ error: e.message }, { status: e.status });
    console.error("Course plan", e instanceof Error ? e.message : "Error");
    return Response.json(
      { error: "Не удалось загрузить или изменить план" },
      { status: 500 },
    );
  }
}
export { handle as GET, handle as POST };
