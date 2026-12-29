"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  const lang =
    typeof window === "undefined"
      ? "ru"
      : window.location.pathname.split("/")[1];
  const locale = lang === "zh" || lang === "en" ? lang : "ru";
  return (
    <html lang={locale}>
      <body>
        <h1>
          {locale === "en"
            ? "Could not open this page"
            : locale === "zh"
              ? "无法打开页面"
              : "Не удалось открыть страницу"}
        </h1>
        <button onClick={reset}>
          {locale === "en"
            ? "Try again"
            : locale === "zh"
              ? "重试"
              : "Повторить"}
        </button>
      </body>
    </html>
  );
}
