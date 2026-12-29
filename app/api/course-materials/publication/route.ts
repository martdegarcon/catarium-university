import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { sameOrigin } from "@/lib/server/release-http";
import { roleOf } from "@/lib/server/study";
import { MaterialError } from "@/lib/server/course-revision";
import { Issues } from "@/lib/server/exchange-files";
import { publication, actionSchema, Stale } from "@/lib/server/publication";
const headers = { "Cache-Control": "private, no-store" };
export async function POST(req: Request) {
  const l = new URL(req.url).searchParams.get("locale");
  const lang = l === "zh" || l === "en" ? l : "ru";
  let requestId: string = randomUUID();
  try {
    const actor = (await getServerSession(authOptions))?.user.id;
    if (!actor || !sameOrigin(req) || (await roleOf(actor)) !== "teacher")
      throw new MaterialError(actor ? 403 : 401, "group", "FORBIDDEN");
    const cmd = actionSchema.parse(await req.json().catch(() => null));
    requestId = cmd.requestId;
    const { data, status } = await publication(actor, cmd, lang);
    if (status === 409) throw new Stale([], "expiresAt");
    return Response.json({ ...data, requestId }, { status, headers });
  } catch (e) {
    const err =
      e instanceof MaterialError
        ? e
        : e instanceof z.ZodError
          ? new MaterialError(
              400,
              e.issues[0]?.path.join(".") || "request",
              "INVALID",
            )
          : new MaterialError(503, "publication", "UNAVAILABLE");
    const issue = new Issues(lang);
    issue.add("Meta", 1, err.field, err.code as Parameters<Issues["add"]>[3]);
    return Response.json(
      {
        code: err.code,
        error: issue.errors[0].message,
        path: err.field,
        changedRows: e instanceof Stale ? e.changedRows : [],
        requestId,
      },
      { status: err.status, headers },
    );
  }
}
