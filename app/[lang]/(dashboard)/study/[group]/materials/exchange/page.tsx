import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { authOptions } from "@/lib/server/auth";
import { scopeSchema, catalogue } from "@/lib/server/exchange";
import { MaterialError } from "@/lib/server/course-revision";
import { isPublication, sheets } from "@/lib/course-exchange";
import { db } from "@/lib/server/db";
import { z } from "zod";
import { SectionCards } from "./section-cards";
import { Exchange } from "./exchange";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ group: string; lang: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const user = (await getServerSession(authOptions))?.user;
  if (user?.role !== "teacher") notFound();
  const { group, lang } = await params;
  if (!z.uuid().safeParse(group).success) notFound();
  const query = await searchParams;
  if (!query.section && !query.from_day && !query.to_day) {
    const {
      rows: [owned],
    } = await db().query(
      "select name from study_groups where id=$1 and teacher_id=$2",
      [group, user.id],
    );
    if (!owned) notFound();
    return <SectionCards group={group} name={owned.name} standalone />;
  }
  const { from_day = 1, to_day = 180, section = "materials" } = query;
  const scope = scopeSchema.safeParse({ group, from_day, to_day, section });
  if (!scope.success) notFound();
  const initial = await catalogue(user.id, scope.data).catch((e) => {
    if (e instanceof MaterialError) notFound();
    throw e;
  });
  const list = sheets(scope.data.section);
  const counts = list.map((key) => initial.rows[key].length);
  const politicians =
    scope.data.section === "References"
      ? initial.rows.References.filter((r) => r.type === "politician").map(
          (r) => ({ id: r.id, name: r["label_" + lang] || r.label_ru }),
        )
      : [];
  // Only the single-row editor needs data. The variable picker uses roles and facts.
  if (list.length > 1) for (const key of list) initial.rows[key] = [];
  initial.rows.References = isPublication(scope.data.section)
    ? initial.rows.References.filter(
        (r) => r.type === "role" || r.type === "fact",
      )
    : [];
  return (
    <Exchange
      politicians={politicians}
      counts={counts}
      key={JSON.stringify(scope.data) + initial.revision}
      scope={scope.data}
      initial={initial}
    />
  );
}
