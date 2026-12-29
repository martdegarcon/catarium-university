import Link from "next/link";
import type { Locale } from "@/app/[lang]/dictionaries";
export function Channels({
  locale,
  social = false,
}: {
  locale: Locale;
  social?: boolean;
}) {
  const labels = {
    ru: ["Новости", "Блоги и соцсети"],
    en: ["News", "Blogs and social media"],
    zh: ["新闻", "博客与社交媒体"],
  }[locale];
  return (
    <nav className="flex gap-6 border-b">
      {labels.map((label, i) => (
        <Link
          key={i}
          href={"/" + locale + "/news" + (i ? "/social" : "")}
          aria-current={i === Number(social) ? "page" : undefined}
          className={
            "pb-3 font-semibold border-b-2 " +
            (i === Number(social)
              ? "border-foreground"
              : "text-muted-foreground border-transparent hover:text-foreground")
          }
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
