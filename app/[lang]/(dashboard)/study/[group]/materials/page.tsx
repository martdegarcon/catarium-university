import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { MaterialError, view } from "@/lib/server/course-revision";
import { db } from "@/lib/server/db";
import { Materials, StoryEditor } from "./materials";
export default async function Page({
  params,
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
  params: Promise<{ group: string }>;
}) {
  const { group } = await params;
  const user = (await getServerSession(authOptions))?.user;
  if (!user || user.role !== "teacher" || !z.uuid().safeParse(group).success)
    notFound();
  if ((await searchParams).view !== "story") {
    const {
      rows: [owned],
    } = await db().query<{ name: string }>(
      "select name from study_groups where id=$1 and teacher_id=$2",
      [group, user.id],
    );
    if (!owned) notFound();
    return <Materials group={group} name={owned.name} />;
  }
  const initial = await view(user.id, group).catch((e) => {
    if (e instanceof MaterialError) notFound();
    throw e;
  });
  return <StoryEditor initial={initial} />;
}
