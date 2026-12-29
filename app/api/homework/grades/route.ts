import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/server/auth";
import { roleOf } from "@/lib/server/study";
import { gradebook } from "@/lib/server/gradebook";
import { z } from "zod";
const headers = { "Cache-Control": "private, no-store" };
export async function GET(req: Request) {
  const user = (await getServerSession(authOptions))?.user.id;
  if (!user || (await roleOf(user)) !== "teacher")
    return new Response(null, { status: user ? 403 : 401, headers });
  const params = new URL(req.url).searchParams;
  const group = params.get("group");
  if (group !== null && !z.uuid().safeParse(group).success)
    return new Response(null, { status: 400, headers });
  const lang = params.get("locale");
  const locale = lang === "en" || lang === "zh" ? lang : "ru";
  const groups = await gradebook(user, group, locale);
  if (group && !groups.length)
    return new Response(null, { status: 403, headers });
  if (params.get("format") === "xlsx") {
    const { workbook } = await import("@/lib/server/gradebook-excel");
    const bytes = await workbook(groups, locale);
    const day = new Date().toLocaleDateString("sv-SE", {
      timeZone: "Europe/Moscow",
    });
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...headers,
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="catarium-' +
          (group ? "group-" + group.slice(0, 8) : "all") +
          "-" +
          day +
          '.xlsx"',
      },
    });
  }
  return Response.json({ groups }, { headers });
}
