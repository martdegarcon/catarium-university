import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  previewRelease,
  previewSchema,
  publishSchema,
  publishRelease,
  ReleaseError,
} from "./homework-release";

export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return (
    !!origin &&
    (origin === new URL(req.url).origin ||
      (!!process.env.NEXTAUTH_URL &&
        origin === new URL(process.env.NEXTAUTH_URL).origin))
  );
}
const messages: Record<string, [string, string]> = {
  GROUP_NOT_FOUND: ["Group unavailable", "班级不可用"],
  TEMPLATE_NOT_FOUND: ["Assignment unavailable", "作业不可用"],
  ASSIGNMENT_NOT_FOUND: ["Enrolment unavailable", "选课记录不可用"],
  EMPTY_GROUP: ["This group has no students", "班级暂无学生"],
  INVALID_VARIANT: ["Student data unavailable", "学生数据不可用"],
  MISSING_SOURCES: ["Data unavailable for day", "以下日期的数据不可用"],
  INVALID_DUE: [
    "Choose a valid deadline within this semester",
    "请选择本学期内有效的截止日期",
  ],
  RELEASE_PENDING: [
    "Publishing requires saved student data",
    "保存学生数据后才能发布",
  ],
  DUPLICATE_WORK: ["Already assigned for this date", "此日期已布置该作业"],
  REQUEST_REUSED: [
    "Request already used with different parameters",
    "请求参数已更改",
  ],
  STALE_PREVIEW: [
    "Data changed. Refresh the preview and recipients.",
    "数据已变更，请刷新预览和收件人。",
  ],
  PREVIEW_REQUIRED: ["Preview this assignment again", "请重新预览作业"],
  INVALID_INPUT: ["Check the form fields", "请检查填写内容"],
  DENIED: ["Access denied", "无权访问"],
  AUTH: ["Sign in", "请登录"],
  TEMPORARY: ["Temporarily unavailable", "暂时不可用"],
};
export async function releaseHttp(
  req: Request,
  user: string | undefined,
  teacher: boolean,
  body: unknown,
  preview = false,
) {
  const lang = new URL(req.url).searchParams.get("locale") ?? "ru";
  const headers = { "Cache-Control": "private, no-store" };
  const requestId =
    z.object({ requestId: z.uuid() }).safeParse(body).data?.requestId ??
    randomUUID();
  try {
    if (!user)
      throw new ReleaseError("AUTH", "Войдите в систему", "session", 401);
    if (!teacher || !sameOrigin(req))
      throw new ReleaseError("DENIED", "Нет доступа", "group", 403);
    const invalid = (path: string): never => {
      throw new ReleaseError(
        "INVALID_INPUT",
        "Проверьте заполнение полей",
        path,
        400,
      );
    };
    if (preview) {
      const parsed = previewSchema.safeParse(body);
      if (!parsed.success)
        return invalid(String(parsed.error.issues[0]?.path[0] ?? "body"));
      return Response.json(await previewRelease(user, parsed.data, lang), {
        headers,
      });
    }
    const parsed = publishSchema.safeParse(body);
    if (!parsed.success)
      return invalid(String(parsed.error.issues[0]?.path[0] ?? "body"));
    const { result, status } = await publishRelease(user, parsed.data);
    return Response.json(result, { headers, status });
  } catch (e) {
    const err =
      e instanceof ReleaseError
        ? e
        : new ReleaseError(
            "TEMPORARY",
            "Выдача временно недоступна",
            "group",
            503,
          );
    if (!(e instanceof ReleaseError))
      console.error(
        "Homework release",
        e instanceof Error ? e.name : "failure",
        requestId,
      );
    const local = (s: string) =>
      lang === "en" || lang === "zh"
        ? messages[err.code][lang === "en" ? 0 : 1] +
          (err.code === "MISSING_SOURCES"
            ? " " + (s.match(/\d{4}-\d{2}-\d{2}|\d+/)?.[0] ?? "")
            : "")
        : s;
    return Response.json(
      {
        error: local(err.message),
        code: err.code,
        path: err.path,
        requestId,
        missingSources: err.missingSources.map(local),
      },
      { headers, status: err.status },
    );
  }
}
