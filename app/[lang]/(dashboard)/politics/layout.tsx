import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/server/auth";
import { studyContext } from "@/lib/server/study";
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect("/" + lang + "/login");
  const { active, role } = await studyContext(session.user.id);
  if (role === "student" && !active) redirect("/" + lang + "/study");
  return children;
}
