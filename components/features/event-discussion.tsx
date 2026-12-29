"use client";
import { CourseDate } from "@/components/features/course-date";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Locale } from "@/app/[lang]/dictionaries";
type Discussion = {
  note?: string;
  revision: number;
  poll?: string;
  choice?: number;
  first?: number;
  second?: number;
  canVote?: boolean;
  options?: { party: string; statement: string }[];
};
const labels = {
  ru: [
    "От преподавателя",
    "Какой позиции вы отдаёте приоритет?",
    "Вы выбрали",
    "Голосов",
    "Голосование завершено",
    "До завершения вы можете изменить выбор. Преподаватель видит общие итоги.",
    "Голос не сохранён. Проверьте статус голосования.",
    "Обсуждение временно недоступно.",
  ],
  en: [
    "Teacher note",
    "Which position do you support?",
    "Your choice",
    "Votes",
    "Voting closed",
    "You can change your vote until the poll closes. Teachers see totals.",
    "Vote not saved. Check the poll status.",
    "Discussion unavailable.",
  ],
  zh: [
    "教师留言",
    "您支持哪一方？",
    "您的选择",
    "票数",
    "投票结束",
    "结束前可修改选择，教师查看汇总结果。",
    "未保存投票，请检查投票状态。",
    "讨论暂不可用。",
  ],
};
export function EventDiscussion({
  day,
  locale,
}: {
  day: number;
  locale: Locale;
}) {
  const t = labels[locale];
  const [busy, wait] = useState(false),
    [failed, fail] = useState(false);
  const { data, error, refetch } = useQuery<Discussion>({
    queryKey: ["discussion", day, locale],
    queryFn: async () => {
      const r = await fetch("/api/events?day=" + day + "&locale=" + locale);
      if (r.status === 404) return {};
      if (!r.ok) throw Error("Unavailable");
      return r.json();
    },
    refetchInterval: 15000,
    retry: 1,
  });
  async function vote(choice: number) {
    wait(true);
    fail(false);
    try {
      const r = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "vote",
          day,
          choice,
          revision: data?.revision,
        }),
      });
      fail(!r.ok);
    } catch {
      fail(true);
    } finally {
      await refetch();
      wait(false);
    }
  }
  if (error) return <p role="alert">{t[7]}</p>;
  if (!data || (!data.note && !data.options?.length)) return null;
  return (
    <section className="rounded-xl border p-5 bg-muted/40 space-y-4">
      {data.note && (
        <div>
          <h3 className="font-semibold">{t[0]}</h3>
          <p className="whitespace-pre-wrap break-words">{data.note}</p>
        </div>
      )}
      {!!data.options?.length && (
        <>
          <h2 className="text-xl font-semibold">
            {data.poll === "closed" ? t[4] : t[1]}
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {data.options.map((p, i) => (
              <button
                key={p.party}
                type="button"
                disabled={!data.canVote || busy}
                onClick={() => vote(i + 1)}
                aria-pressed={data.choice === i + 1}
                className="text-left rounded-lg border bg-card p-4 space-y-2 enabled:hover:border-teal-600 aria-pressed:ring-2 aria-pressed:ring-teal-600"
              >
                <b>{p.party}</b>
                <span className="block">{p.statement}</span>
                {data.choice === i + 1 && (
                  <span className="block text-sm font-semibold">✓ {t[2]}</span>
                )}
                {data.poll === "closed" && (
                  <span className="block font-semibold">
                    {t[3]} · {i === 0 ? data.first : data.second}
                  </span>
                )}
              </button>
            ))}
          </div>
          {data.canVote && (
            <p className="text-sm text-muted-foreground">{t[5]}</p>
          )}
          {failed && <p role="alert">{t[6]}</p>}
        </>
      )}
    </section>
  );
}

export function DiscussionIndex({ locale }: { locale: Locale }) {
  const { data } = useQuery<
    {
      day: number;
      poll: string;
      title: string;
      annotated: boolean;
      voted: boolean;
    }[]
  >({
    queryKey: ["discussion-index", locale],
    queryFn: async () => {
      const r = await fetch("/api/events?index=1&locale=" + locale);
      if (!r.ok) throw Error("Discussion index unavailable");
      return r.json();
    },
    refetchInterval: 20000,
    retry: 1,
  });
  if (!data?.length) return null;
  const t = {
    ru: [
      "Обсуждения группы",
      "Голосование",
      "Вы проголосовали",
      "Итоги",
      "Примечание",
      "День",
    ],
    en: ["Group discussions", "Vote", "Voted", "Results", "Note", "Day"],
    zh: ["小组讨论", "投票", "已投票", "结果", "备注", "教学日"],
  }[locale];
  return (
    <section className="rounded-xl border p-4 space-y-2">
      <h2 className="font-semibold">
        {t[0]} · {data.length}
      </h2>
      <div className="max-h-52 overflow-y-auto divide-y">
        {data.map((d) => (
          <Link
            href={`/${locale}/news/${d.day}#discussion`}
            key={d.day}
            className="flex items-center gap-3 py-2 text-sm hover:underline"
          >
            <span className="rounded-md bg-muted px-2 py-1">
              <CourseDate lang={locale} prefix={t[5]} day={d.day} />
            </span>
            <span className="flex-1">{d.title}</span>
            {d.annotated && <span>{t[4]}</span>}
            {d.poll !== "off" && (
              <strong className="text-teal-700 dark:text-teal-300">
                {d.poll === "closed" ? t[3] : d.voted ? t[2] : t[1]}
              </strong>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}
