"use client";
import { useState } from "react";
import Link from "next/link";
import type { Locale } from "../../../dictionaries";
export function PostBody({
  text,
  company,
  href,
  locale,
  full,
}: {
  text: string;
  company: string;
  href: string;
  locale: Locale;
  full: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const length = locale === "zh" ? 74 : 185;
  const split = text.indexOf("\n\n");
  const end =
    split > 0 && split < length + 65
      ? split
      : locale === "zh"
        ? length
        : text.lastIndexOf(" ", length);
  const clipped =
    !full &&
    text.length > length &&
    end > 0 &&
    text.length - end > (locale === "zh" ? 14 : 32);
  const preview = clipped && !expanded;
  const excerpt = preview
    ? text.slice(0, end) + (end === split ? "" : "…")
    : text;
  return (
    <div className="px-6 pb-5">
      <p className="leading-[1.65] text-[16px] whitespace-pre-line">
        {excerpt.split(company).map((part, i) => (
          <span key={i}>
            {i > 0 && (
              <Link
                className="font-medium text-teal-800 hover:underline dark:text-teal-300"
                href={href}
              >
                {company}
              </Link>
            )}
            {part}
          </span>
        ))}
      </p>
      {clipped && (
        <button
          type="button"
          aria-expanded={expanded}
          className="mt-2 font-semibold text-sm text-teal-800 hover:underline dark:text-teal-300"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? { ru: "Свернуть", en: "Show less", zh: "收起" }[locale]
            : { ru: "Читать далее", en: "Read more", zh: "展开全文" }[locale]}
        </button>
      )}
    </div>
  );
}
