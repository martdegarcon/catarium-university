"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useState } from "react";
export function VariantBanner({
  lang,
  teacher,
  name,
  login,
  number,
  term,
}: {
  lang: string;
  teacher: boolean;
  name: string;
  login: string;
  number: number;
  term: string;
}) {
  const t = (ru: string, en: string, zh: string) =>
    lang === "zh" ? zh : lang === "en" ? en : ru;
  const [error, setError] = useState(false);
  async function reset() {
    try {
      const r = await fetch("/api/study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "preview", assignment: null }),
      });
      if (!r.ok) throw Error();
      location.assign("/" + lang + "/study");
    } catch {
      setError(true);
    }
  }
  return (
    <div className="mb-5 flex items-center justify-between gap-4 rounded-xl border bg-muted/60 px-4 py-2 text-sm">
      <Link
        href={"/" + lang + (teacher ? "/study" : "/homework")}
        className="hover:underline"
      >
        {teacher
          ? t("Просмотр студента", "Student preview", "学生预览") +
            " · " +
            login +
            " · "
          : ""}
        {name} · {term} · {t("Вариант №", "Variant", "个人版本")}{" "}
        {String(number).padStart(3, "0")}
      </Link>
      {teacher && (
        <Button size="sm" variant="outline" onClick={reset}>
          {error
            ? t("Повторить", "Retry", "重试")
            : t("Выйти из просмотра", "Exit preview", "退出预览")}
        </Button>
      )}
    </div>
  );
}
