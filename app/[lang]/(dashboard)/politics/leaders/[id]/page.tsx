import { profileCover } from "@/lib/server/catalog-runtime";
import { CatalogImage } from "@/components/features/catalog-image";
import { redirect } from "next/navigation";
import { readingCourse } from "@/lib/server/release-data";
import { headline } from "@/lib/server/news-copy";
import { PublicationReturn } from "@/components/features/news/publication-return";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import type { Locale } from "@/app/[lang]/dictionaries";
import { leaderProfiles, leaderTitle } from "@/lib/opinion-leaders";
import { publicComment } from "@/lib/server/public-comments";
import { authOptions } from "@/lib/server/auth";
import { rows } from "@/lib/server/api";
import { studyContext } from "@/lib/server/study";

export default async function LeaderCard({
  params,
}: {
  params: Promise<{ lang: Locale; id: string }>;
}) {
  const { lang, id } = await params;

  const session = await getServerSession(authOptions);
  if (!session || session.user.role === "admin") notFound();
  const { active } = await studyContext(session.user.id);
  const t = (ru: string, en: string, zh: string) => ({ ru, en, zh })[lang];
  const day = active?.news_day ?? 1;
  const course = await readingCourse(active?.group_id, day, session.user.id);
  const person = leaderProfiles(course.editorial).find((l) => l.id === id);
  if (!person) notFound();
  const profile =
    course.editorial?.Leaders?.[id] ??
    course.editorial?.["extra/Leaders"]?.[id];
  const articles = await rows(
    "select id,title from campus.editions where language=$1 and id<=$2 order by id desc",
    [lang, day],
  );
  if (
    active?.calendarStart &&
    articles.some(
      (a) =>
        publicComment(Number(a.id), lang, active.variant_no, course)?.leader ===
        id,
    )
  )
    redirect("/" + lang + "/news/social?author=" + id);
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <PublicationReturn locale={lang}>
        <Link
          href={`/${lang}/politics?tab=persons`}
          className="text-sm underline underline-offset-4"
        >
          ← {leaderTitle[lang]}
        </Link>
      </PublicationReturn>
      <header className="space-y-3 rounded-2xl border bg-card p-6">
        <p className="text-sm text-muted-foreground">
          {t("Лидер общественного мнения", "Opinion leader", "意见领袖")}
        </p>
        <CatalogImage src={profileCover(course.editorial, id)} />
        <CatalogImage src={profile?.image} small />
        <h1 className="text-3xl font-bold">
          {profile?.["name_" + lang] ?? person.name[lang]}
        </h1>
        <p className="font-medium text-muted-foreground">
          {profile?.["role_" + lang] ?? person.role[lang]}
        </p>
        <p className="leading-relaxed">
          {profile?.["bio_" + lang] ?? person.bio[lang]}
        </p>
      </header>
      <h2 className="text-xl font-semibold">
        {t("Публикации и комментарии", "Posts and comments", "帖子与评论")}
      </h2>
      {course.rendered
        ?.filter(
          (c) =>
            c.sheet === "Posts" &&
            c.fields.leader === id &&
            c.fields.id.length === 36,
        )
        .map(({ fields: f }) => (
          <Link
            className="block rounded-xl border p-4 hover:underline"
            key={f.id}
            href={`/${lang}/news/social?post=${f.id}`}
          >
            {f["body_" + lang]}
          </Link>
        ))}
      {articles.map((a) => {
        const voice = publicComment(
          Number(a.id),
          lang,
          active?.variant_no ?? 0,
          course,
        );
        if (voice?.leader !== id) return null;
        return (
          <section className="space-y-4 rounded-2xl border p-6" key={a.id}>
            <div className="text-sm text-muted-foreground">
              {voice.channel} · {t("День", "Day", "第")} {a.id}
            </div>
            <Link
              className="block leading-7 hover:underline"
              href={`/${lang}/news/social?post=${id}-${a.id}`}
            >
              {voice.post}
              <span className="block mt-2 text-sm font-medium text-teal-800 dark:text-teal-300 underline underline-offset-4">
                {t("Открыть публикацию", "Open post", "查看帖子")} →
              </span>
            </Link>
            <div className="border-t pt-4">
              <p className="text-sm text-muted-foreground">
                {t("Комментарий к статье", "Comment on", "评论文章")}
              </p>
              <Link
                className="block font-medium underline underline-offset-4"
                href={`/${lang}/news/${a.id}`}
              >
                {headline(a.id, lang, course)}
              </Link>
              <blockquote className="mt-3 border-l-2 pl-3">
                {voice.quote}
              </blockquote>
            </div>
          </section>
        );
      })}
    </article>
  );
}
