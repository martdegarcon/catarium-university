"use client";
import { useState } from "react";
import { calendarLabel, courseDate } from "@/lib/course-calendar";

export function EditionForm({
  work,
  lang,
  first,
  last,
  origin,
  day,
}: {
  work: string;
  lang: string;
  first: number;
  last: number;
  origin: string;
  day?: number;
}) {
  const [failed, setFailed] = useState(false);
  const t = (ru: string, en: string, zh: string) =>
    lang === "zh" ? zh : lang === "en" ? en : ru;
  return (
    <form
      action="/api/homework/edition"
      method="post"
      onSubmit={async (event) => {
        event.preventDefault();
        const submitter = (event.nativeEvent as SubmitEvent).submitter;
        const body = new FormData(event.currentTarget, submitter);
        setFailed(false);
        try {
          const res = await fetch("/api/homework/edition", {
            method: "POST",
            body,
            headers: { "X-Homework-Edition": "1" },
          });
          if (res.status !== 204) throw Error();
          window.location.assign("/" + lang + "/homework?work=" + work);
        } catch {
          setFailed(true);
        }
      }}
      className="flex items-center gap-3 flex-wrap rounded-lg bg-muted px-4 py-3 text-sm"
    >
      <input type="hidden" name="work" value={work} />
      <input type="hidden" name="lang" value={lang} />
      <label className="flex items-center gap-3">
        {day
          ? t("Архив работы", "Assignment archive", "作业存档")
          : t("Данные на дату", "Data as of", "数据日期")}
        <select
          name="day"
          className="border rounded-md bg-background p-2"
          defaultValue={day ?? last}
        >
          {Array.from({ length: last - first + 1 }, (_, i) => first + i).map(
            (d) => (
              <option key={d} value={d}>
                {calendarLabel(courseDate(origin, d), lang)}
              </option>
            ),
          )}
        </select>
      </label>
      <button
        type="submit"
        className="font-medium underline underline-offset-4"
      >
        {day
          ? t("Сменить дату", "Change date", "更改日期")
          : t(
              "Открыть архив работы",
              "Open assignment archive",
              "打开作业存档",
            )}
      </button>
      {day && (
        <button
          type="submit"
          name="exit"
          value="1"
          className="ml-auto underline underline-offset-4"
        >
          {t(
            "Вернуться к текущим данным",
            "Return to current data",
            "返回当前数据",
          )}
        </button>
      )}
      {failed && (
        <span role="alert">
          {t(
            "Архив временно недоступен",
            "Archive temporarily unavailable",
            "存档暂不可用",
          )}
        </span>
      )}
    </form>
  );
}
