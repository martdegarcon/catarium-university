import Link from "next/link";
import type { Locale } from "@/app/[lang]/dictionaries";
type Publication = {
  bulletin?: string;
  title: string;
  content: string;
  author?: string | null;

  tags?: string[] | null;
  links?: { path: string; label: string }[];
};
export function Search({
  locale,
  value,
  onChange,
}: {
  locale: Locale;
  value: string;
  onChange: (q: string) => void;
}) {
  const label = {
    ru: "Поиск по публикациям и авторам",
    en: "Search articles and authors",
    zh: "搜索文章和作者",
  }[locale];
  return (
    <input
      type="search"
      className="w-full rounded-lg border bg-background py-2 px-3"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
export function Story({ news, locale }: { news: Publication; locale: Locale }) {
  if (!news.links?.length)
    return news.bulletin ? (
      <p className="mt-4 leading-relaxed">{news.bulletin}</p>
    ) : null;
  return (
    <aside className="my-6 border-t pt-4 space-y-3">
      {news.bulletin && (
        <section className="rounded-xl border bg-muted/40 p-4">
          <h3 className="mb-2 font-semibold">
            {
              {
                ru: "Участники и рынок труда",
                en: "Participants and hiring",
                zh: "参与者与招聘",
              }[locale]
            }
          </h3>
          <p className="leading-relaxed">{news.bulletin}</p>
        </section>
      )}
      <strong>
        {
          {
            ru: "Материалы и справочники по теме",
            en: "Coverage and related records",
            zh: "相关报道和资料",
          }[locale]
        }
      </strong>
      {news.links?.map((link) => (
        <Link
          className="block underline underline-offset-4"
          key={link.path}
          href={`/${locale}/${link.path}`}
        >
          {link.label}
        </Link>
      ))}
    </aside>
  );
}
