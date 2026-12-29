import { boundedForm } from "@/lib/server/course-upload";
import { createHash, randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { roleOf } from "@/lib/server/study";
import { sameOrigin } from "@/lib/server/release-http";
import {
  view,
  command,
  changeCourse,
  MaterialError,
} from "@/lib/server/course-revision";
import { readRow, rowBook } from "@/lib/server/course-row-book";
const headers = { "Cache-Control": "private, no-store" };
const selection = z.object({
  group: z.uuid(),
  kind: z.enum(["News", "Posts"]),
  id: z.string(),
  choice: z.coerce.number().int().nonnegative(),
});
const messages: Record<string, string[]> = {
  FORBIDDEN: ["Нет доступа", "Access denied", "无权访问"],
  NOT_FOUND: ["Группа не найдена", "Group not found", "未找到班级"],
  INVALID: ["Проверьте данные", "Check the data", "请检查数据"],
  READ_ONLY: [
    "Поле доступно только для чтения",
    "Read-only field",
    "此字段为只读",
  ],
  ALREADY_OPEN: [
    "Дата недоступна для изменений",
    "This day cannot be edited",
    "该日期不可修改",
  ],
  CONFLICT: [
    "Редакция изменилась. Обновите страницу и проверьте ещё раз.",
    "Revision changed. Reload and check again.",
    "版本已变更，请刷新并重新检查。",
  ],
  UNCHANGED: ["Нет изменений", "No changes", "没有更改"],
  UNAVAILABLE: [
    "Материалы временно недоступны",
    "Materials temporarily unavailable",
    "资料暂不可用",
  ],
};
async function handle(req: Request) {
  const params = new URL(req.url).searchParams;
  let requestId: string = randomUUID();
  try {
    const user = (await getServerSession(authOptions))?.user.id;
    if (
      !user ||
      (await roleOf(user)) !== "teacher" ||
      (req.method === "POST" && !sameOrigin(req))
    )
      throw new MaterialError(user ? 403 : 401, "group", "FORBIDDEN");
    if (req.method === "GET") {
      const data = await view(user, z.uuid().parse(params.get("group")));
      if (!params.has("id")) return Response.json(data, { headers });
      const key = selection.parse(Object.fromEntries(params));
      return new Response(await rowBook(data, key), {
        headers: {
          ...headers,
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": 'attachment; filename="course-row.xlsx"',
        },
      });
    }
    const max = 10 * 1024 * 1024;
    if (Number(req.headers.get("content-length")) > max + 16384)
      throw new MaterialError(413, "file", "INVALID");
    let payload: unknown, wholeFile;
    if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
      const form = await boundedForm(req);
      requestId = z.uuid().safeParse(form?.get("requestId")).data ?? requestId;
      const file = form?.get("file");
      if (
        !(file instanceof File) ||
        form?.getAll("file").length !== 1 ||
        file.size > max
      )
        throw new MaterialError(422, "file", "INVALID");
      const key = selection.parse(Object.fromEntries(params));
      const revision = z.coerce
        .number()
        .int()
        .nonnegative()
        .parse(form.get("revision") ?? -1);
      // Match the version in the downloaded book to the submitted version.
      // changeCourse checks current state under lock after handling exact retries.
      const row = await readRow(
        file,
        { ...(await view(user, key.group)), revision },
        key,
      );
      wholeFile = createHash("sha256")
        .update(new Uint8Array(await file.arrayBuffer()))
        .digest("hex");
      payload = {
        action: "save",
        group: key.group,
        requestId: form.get("requestId"),
        revision,
        baseRevision: form.get("baseRevision"),
        row,
      };
    } else payload = await req.json().catch(() => null);
    requestId =
      z.object({ requestId: z.uuid() }).safeParse(payload).data?.requestId ??
      requestId;
    const data = command.parse(payload);
    const { created, ...result } = await changeCourse(user, data, wholeFile);
    return Response.json(result, { headers, status: created ? 201 : 200 });
  } catch (e) {
    const error =
      e instanceof MaterialError
        ? e
        : e instanceof z.ZodError
          ? new MaterialError(
              e.issues[0]?.path[0] === "row" ? 422 : 400,
              e.issues[0]?.path.join(".") || "body",
              "INVALID",
            )
          : new MaterialError(503, "course", "UNAVAILABLE");
    const locale = params.get("locale");
    const message =
      messages[error.code][locale === "zh" ? 2 : locale === "en" ? 1 : 0];
    return Response.json(
      { code: error.code, path: error.field, error: message, requestId },
      { headers, status: error.status },
    );
  }
}
export { handle as GET, handle as POST };
