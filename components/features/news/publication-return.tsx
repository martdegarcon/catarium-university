"use client";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Locale } from "@/app/[lang]/dictionaries";

// Only accept known local publication identifiers, never arbitrary URLs.
export function PublicationReturn({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const params = useSearchParams();
  const post = params.get("post");
  const article = params.get("article");
  const t = (ru: string, en: string, zh: string) => ({ ru, en, zh })[locale];
  const feed = params.get("feed") === "1";
  const social =
    params.get("social") === "1" &&
    post &&
    /^(company|person)-[1-9][0-9]{0,2}$/.test(post);
  const target =
    post && /^[a-z-]+-[1-9][0-9]{0,2}$/.test(post)
      ? {
          path: social
            ? "social?profileOf=" + post
            : "social" + (feed ? "#" : "?post=") + post,
          label: social
            ? t("К профилю", "Back to profile", "返回主页")
            : feed
              ? t("К блогам и соцсетям", "Back to posts", "返回社交动态")
              : t("К публикации", "Back to post", "返回帖子"),
        }
      : article && /^[1-9][0-9]{0,5}$/.test(article)
        ? { path: article, label: t("К статье", "Back to article", "返回报道") }
        : null;
  if (!target) return children;
  return (
    <Link
      className="inline-flex items-center gap-2 text-sm font-medium hover:underline underline-offset-4"
      href={`/${locale}/news/${target.path}`}
    >
      <ArrowLeft size={16} />
      {target.label}
    </Link>
  );
}
