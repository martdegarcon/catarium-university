import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { sameOrigin } from "@/lib/server/release-http";
import { archiveCookie, openEdition } from "@/lib/server/release-data";
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!sameOrigin(req) || session?.user.role !== "student")
    return new Response(null, { status: 403 });
  const body = await req.formData().catch(() => null);
  const work = z.uuid().safeParse(body?.get("work"));
  const lang = z.enum(["ru", "en", "zh"]).safeParse(body?.get("lang"));
  if (!work.success || !lang.success)
    return new Response(null, { status: 400 });
  const day = Number(body?.get("day")),
    exit = body?.get("exit") === "1";
  if (
    !exit &&
    !(await openEdition(session.user.id, work.data, day).catch(() => null))
  )
    return new Response(null, { status: 404 });
  const res = new NextResponse(null, {
    status: req.headers.get("X-Homework-Edition") === "1" ? 204 : 303,
    headers: {
      Location: "/" + lang.data + "/homework?work=" + work.data,
      "Cache-Control": "private, no-store",
    },
  });
  res.cookies.set(
    archiveCookie,
    exit ? "" : work.data + "." + day + "." + session.user.id,
    {
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NEXTAUTH_URL?.startsWith("https:"),
      path: "/",
      ...(exit ? { maxAge: 0 } : {}),
    },
  );
  return res;
}
