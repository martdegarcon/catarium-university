import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "./auth";
import { roleOf } from "./study";
import { releaseTransaction } from "./homework-release";
import { sameOrigin } from "./release-http";
import { groupSchema, saveTemplate, templates } from "./scenario-templates";
import { previewScenario, startScenario } from "./scenario-preview";
import { projectionInput } from "./crisis-preview";
import { ScenarioError, parse, builtinId } from "./scenario-rules";

const headers = { "Cache-Control": "private, no-store" };
export function scenarioHandler(action: "list" | "save" | "preview" | "run") {
  return async function handle(req: Request) {
    const params = new URL(req.url).searchParams,
      lang = params.get("locale");
    const locale = lang === "en" || lang === "zh" ? lang : "ru";
    let requestId: string = randomUUID();
    try {
      const user = (await getServerSession(authOptions))?.user.id;
      if (!user) throw new ScenarioError("DENIED", "session", 401);
      if (
        (await roleOf(user)) !== "teacher" ||
        (req.method === "POST" && !sameOrigin(req))
      )
        throw new ScenarioError("DENIED", "session", 403);
      const body =
        req.method === "POST" ? await req.json().catch(() => null) : null;
      if (req.method === "POST" && !body)
        throw new ScenarioError("FIELD", "body", 400);
      if (z.uuid().safeParse(body?.requestId).success)
        requestId = body.requestId;
      const { data, status } = await releaseTransaction(async (c) => {
        if (action === "save") return saveTemplate(c, user, body);
        if (action === "run") return startScenario(c, user, body);
        await c.query(
          "set transaction isolation level repeatable read, read only",
        );
        if (action === "preview" && req.method === "GET") {
          const query = projectionInput.safeParse(Object.fromEntries(params));
          if (!query.success)
            throw new ScenarioError(
              "FIELD",
              String(query.error.issues[0]?.path[0] ?? "request"),
              400,
            );
          return {
            status: 200,
            data: await previewScenario(c, user, {
              ...query.data,
              versionId: builtinId,
            }),
          };
        }
        return {
          status: 200,
          data:
            action === "preview"
              ? await previewScenario(c, user, body)
              : await templates(
                  c,
                  user,
                  parse(groupSchema, { groupId: params.get("groupId") })
                    .groupId,
                ),
        };
      });
      return Response.json({ ...data, requestId }, { headers, status });
    } catch (e) {
      const err =
        e instanceof ScenarioError
          ? e
          : new ScenarioError("TEMPORARY", "scenario", 503);
      return Response.json(err.response(locale, requestId), {
        headers,
        status: err.status,
      });
    }
  };
}
