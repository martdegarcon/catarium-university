import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ sha: string }> },
) {
  const { sha } = await params;
  if (
    !/^[a-f0-9]{64}$/.test(sha) ||
    !(await getServerSession(authOptions))?.user.id
  )
    return new Response(null, { status: 404 });
  const {
    rows: [row],
  } = await db().query("select image from campus.catalog_asset where sha=$1", [
    sha,
  ]);
  if (!row) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.image), {
    headers: {
      "Cache-Control": "private, max-age=86400",
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
