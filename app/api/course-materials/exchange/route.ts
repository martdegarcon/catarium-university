import { boundedForm } from "@/lib/server/course-upload";
import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { roleOf } from "@/lib/server/study";
import { sameOrigin } from "@/lib/server/release-http";
import { MaterialError } from "@/lib/server/course-revision";
import {
  scopeSchema,
  catalogue,
  exchange,
  metaSchema,
} from "@/lib/server/exchange";
import { encode, Issues } from "@/lib/server/exchange-files";

const headers = { "Cache-Control": "private, no-store" };
async function handle(req: Request) {
  const p = new URL(req.url).searchParams,
    locale = p.get("locale"),
    lang = locale === "en" || locale === "zh" ? locale : "ru";
  let requestId: string = randomUUID();
  try {
    const user = (await getServerSession(authOptions))?.user.id;
    if (
      !user ||
      (await roleOf(user)) !== "teacher" ||
      (req.method === "POST" && !sameOrigin(req))
    )
      throw new MaterialError(user ? 403 : 401, "group", "FORBIDDEN");
    const scope = scopeSchema.parse(Object.fromEntries(p));
    const format = z
      .enum(["json", "xlsx", "csv", "form"])
      .parse(p.get("format") ?? "json");
    if (req.method === "GET") {
      const data = await catalogue(user, scope);
      if (format === "json") return Response.json(data, { headers });
      if (format === "form") throw new MaterialError(400, "format", "INVALID");
      const bytes = await encode(data, scope, format);
      return new Response(bytes, {
        headers: {
          ...headers,
          "Content-Disposition":
            'attachment; filename="course-' +
            scope.section +
            "." +
            format +
            '"',
          "Content-Type":
            format === "csv"
              ? "text/csv; charset=utf-8"
              : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      });
    }
    if (format === "json") throw new MaterialError(400, "format", "INVALID");
    const max = 10 * 1024 * 1024;
    if (Number(req.headers.get("content-length")) > max + 65536)
      throw new MaterialError(413, "file", "INVALID");
    const form = await boundedForm(req);
    if (!form) throw new MaterialError(400, "file", "INVALID");
    function json(v: unknown) {
      try {
        return JSON.parse(String(v));
      } catch {
        return null;
      }
    }
    const meta = metaSchema.parse(json(form.get("meta")));
    requestId = meta.requestId;
    const file = form.get("file");
    if (
      format !== "form" &&
      (!(file instanceof File) ||
        form.getAll("file").length !== 1 ||
        file.size > max)
    )
      throw new MaterialError(
        file instanceof File && file.size > max ? 413 : 422,
        "file",
        "INVALID",
      );
    const upload =
      format === "form"
        ? ({
            format,
            fields: z
              .record(z.string(), z.string().max(32000))
              .parse(json(form.get("fields"))),
          } as const)
        : ({ format, bytes: await (file as File).arrayBuffer() } as const);
    const { status, data } = await exchange(user, scope, meta, upload, lang);
    return Response.json({ ...data, requestId }, { headers, status });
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
          : new MaterialError(503, "exchange", "UNAVAILABLE");
    const issue = new Issues(lang);
    issue.add("Meta", 1, err.field, err.code as Parameters<Issues["add"]>[3]);
    return Response.json(
      {
        requestId,
        code: err.code,
        path: err.field,
        error: issue.errors[0].message,
        errors: issue.errors,
      },
      { headers, status: err.status },
    );
  }
}
export { handle as GET, handle as POST };
