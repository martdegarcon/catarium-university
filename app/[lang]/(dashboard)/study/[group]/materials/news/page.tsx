import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { teacherNews } from "@/lib/server/group-news";
import { NewsWizard } from "./news-wizard";

export default async function Page({
  params,
}: {
  params: Promise<{ group: string }>;
}) {
  const { group } = await params;
  const user = (await getServerSession(authOptions))?.user;
  if (user?.role !== "teacher" || !z.uuid().safeParse(group).success)
    notFound();
  const state = await teacherNews(user.id, group);
  if (!state) notFound();
  return (
    <NewsWizard
      key={group + "-" + state.revision}
      group={group}
      initial={state}
    />
  );
}
