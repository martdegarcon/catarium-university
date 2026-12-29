import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { courseRows } from "./release-data";
export async function rows(sql: string, values: unknown[] = []) {
  return courseRows(sql, values);
}
export function endpoint(
  load: (ctx: {
    userId: string;
    lang: string;
    params: URLSearchParams;
    id: string;
  }) => Promise<unknown>,
  kind?: "uuid" | "number",
) {
  return async (
    req: Request,
    context: { params: Promise<Record<string, string>> },
  ) => {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id)
      return Response.json({ message: "Unauthorized" }, { status: 401 });
    if (session.user.role === "admin")
      return new Response(null, { status: 403 });
    const params = new URL(req.url).searchParams;
    const locale = params.get("locale");
    const lang = locale === "en" || locale === "zh" ? locale : "ru";
    const id = (await context.params)?.id ?? "";
    if (
      (kind === "uuid" &&
        !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) ||
      (kind === "number" && !/^\d{1,9}$/.test(id))
    )
      return Response.json({ message: "Invalid ID" }, { status: 400 });
    try {
      const data = await load({ userId: session.user.id, lang, params, id });
      return data == null
        ? Response.json({ message: "Not found" }, { status: 404 })
        : Response.json(data);
    } catch (error) {
      console.error(
        "Data request failed",
        error instanceof Error ? error.message : "Unknown",
      );
      return Response.json({ message: "Database error" }, { status: 500 });
    }
  };
}
