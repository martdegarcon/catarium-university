import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { authOptions } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function Page({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const user = (await getServerSession(authOptions))?.user;
  if (user?.role !== "teacher") notFound();
  const { lang } = await params;
  const t = (ru: string, en: string, zh: string) =>
    lang === "zh" ? zh : lang === "en" ? en : ru;
  const { rows } = await db().query<{ id: string; name: string; term: string }>(
    "select id,name,term from study_groups where teacher_id=$1 order by term desc,name,id",
    [user.id],
  );
  const link = (id: string) => "/" + lang + "/study/" + id + "/materials";
  if (rows.length === 1) redirect(link(rows[0].id));
  return (
    <section className="mx-auto w-full max-w-3xl space-y-5">
      <h1 className="text-3xl font-bold">
        {t("Материалы курса", "Course materials", "课程资料")}
      </h1>
      {rows.length ? (
        <>
          <p className="text-muted-foreground">
            {t(
              "Выберите группу, для которой хотите изменить материалы.",
              "Choose a group to edit its materials.",
              "选择要编辑资料的班级。",
            )}
          </p>
          <div className="grid gap-3">
            {rows.map((g) => (
              <Link
                key={g.id}
                href={link(g.id)}
                className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4 hover:bg-muted"
              >
                <span className="min-w-0 break-words font-medium">
                  {g.name} · {g.term}
                </span>
                <ArrowRight className="size-4 shrink-0" />
              </Link>
            ))}
          </div>
        </>
      ) : (
        <Link
          className="inline-flex rounded-lg border p-3"
          href={"/" + lang + "/study"}
        >
          {t("Создать учебную группу", "Create a group", "创建班级")}
        </Link>
      )}
    </section>
  );
}
