import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/server/auth";
import { roleOf } from "@/lib/server/study";
import { releaseHttp } from "@/lib/server/release-http";
export async function POST(req: Request) {
  const user = (await getServerSession(authOptions))?.user.id;
  const body = req.headers.get("content-type")?.startsWith("application/json")
    ? await req.json().catch(() => null)
    : null;
  return releaseHttp(
    req,
    user,
    !!user && (await roleOf(user)) === "teacher",
    body,
    true,
  );
}
