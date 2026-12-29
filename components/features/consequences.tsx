"use client";
import { localizedRegistry } from "@/lib/registry-label";
import { CourseDate } from "@/components/features/course-date";
import { useSession } from "next-auth/react";
import { RecordCard } from "./journal";
import type { Proceeding } from "@/lib/server/proceedings";
import { Transfers } from "./personnel";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { Locale } from "@/app/[lang]/dictionaries";

type Entry = {
  day: number;
  project: string;
  company_id: string;
  company: string;
};
type Outcome = Entry & {
  profit_delta: number;
  pay_delta: number;
  reason: string;
  pay_after: number;
  profit_after: number;
  balance_after: number;
  lead?: string;
  leadId?: string;
  active: boolean;
  ministry_name: string;
  ministryId?: string;
};
type ResponseItem = Entry & {
  story: number;
  party: string;
  partyId?: string;
  statement: string;
  speaker?: { uuid: string; name: string };
  peer?: { uuid: string; name: string; day: number };
};
type Props = {
  locale: Locale;
  scope: "article" | "company" | "person" | "ministry" | "party";
  id: string | number;
};
const copy = {
  ru: [
    "Учебный день",
    "Итоги проектов",
    "Средняя зарплата",
    "Чистая прибыль",
    "Баланс",
    "Куратор",
    "Завершённое назначение",
    "Заявления партий",
    "Не удалось загрузить события",
    "Сценарий",
    "До → после, KAT",
    "Представитель партии",
    "По тому же проекту",
  ],
  en: [
    "Study day",
    "Project outcomes",
    "Average pay",
    "Net profit",
    "Balance",
    "Coordinator",
    "Past appointment",
    "Party statements",
    "Events unavailable",
    "Simulation",
    "Before → after, KAT",
    "Party spokesperson",
    "On the same project",
  ],
  zh: [
    "教学日",
    "项目结果",
    "平均工资",
    "净利润",
    "资产总额",
    "负责人",
    "过往任命",
    "政党声明",
    "事件加载失败",
    "模拟",
    "变化前 → 变化后，KAT",
    "政党发言人",
    "同一项目",
  ],
};
export function Consequences(props: Props) {
  return useSession().data?.user.role === "teacher" ? (
    <Details {...props} />
  ) : null;
}
function Details({ locale, scope, id }: Props) {
  const t = copy[locale];
  const { data, error } = useQuery<{
    transfers: import("@/lib/server/personnel").Transfer[];
    records: Proceeding[];
    results: Outcome[];
    reactions: ResponseItem[];
    day: number;
  }>({
    queryKey: ["consequences", scope, id, locale],
    select: (data) => localizedRegistry(data, locale),
    queryFn: async () => {
      const r = await fetch(
        "/api/consequences?" +
          new URLSearchParams({ locale, scope, key: String(id) }),
      );
      if (!r.ok) throw Error("Events unavailable");
      return r.json();
    },
    refetchInterval: scope === "article" ? false : 30000,
    retry: 1,
  });
  if (error) return <p role="alert">{t[8]}</p>;
  if (!data || (!data.results.length && !data.reactions.length)) return null;
  const number = new Intl.NumberFormat(locale);
  const title = (r: Entry) => (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <Link
        href={`/${locale}/news/${r.day}`}
        className="underline underline-offset-4"
      >
        <CourseDate lang={locale} prefix={t[0]} day={r.day} />
      </Link>{" "}
      ·{" "}
      <Link
        href={`/${locale}/labor-market/companies/${r.company_id}`}
        className="hover:underline"
      >
        {r.company}
      </Link>{" "}
      · {r.project}
    </div>
  );
  return (
    <section className="space-y-4">
      <Transfers history={data.transfers ?? []} locale={locale} />
      {data.records?.map((record) => (
        <RecordCard
          key={record.story}
          record={record}
          locale={locale}
          embedded
        />
      ))}
      {data.results.length > 0 && (
        <>
          <h2 className="text-xl font-semibold">
            {t[1]} · {t[9]}
          </h2>
          {data.results.map((r) => (
            <article
              className="rounded-xl border bg-card p-5 space-y-3"
              key={r.day}
            >
              {title(r)}
              <h3 className="font-semibold">{r.reason}</h3>
              <div className="text-sm text-muted-foreground">{t[10]}</div>
              <dl className="grid gap-3 xl:grid-cols-3">
                {[
                  [r.pay_after, r.pay_delta],
                  [r.profit_after, r.profit_delta],
                  [r.balance_after, r.profit_delta],
                ].map(([after, delta], i) => (
                  <div key={i} className="rounded-lg bg-muted p-3">
                    <dt className="text-sm">{t[2 + i]}</dt>
                    <dd className="tabular-nums">
                      {number.format(after - delta)} →{" "}
                      <b>{number.format(after)}</b>
                      <span className="block text-sm">
                        {delta > 0 ? "+" : ""}
                        {number.format(delta)} KAT
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
              {r.leadId && (
                <p className="text-sm">
                  {t[r.active ? 5 : 6]} ·{" "}
                  <Link
                    className="underline"
                    href={`/${locale}/politics/persons/${r.leadId}`}
                  >
                    {r.lead}
                  </Link>{" "}
                  ·{" "}
                  <Link
                    className="hover:underline"
                    href={`/${locale}/politics/ministries/${r.ministryId}`}
                  >
                    {r.ministry_name}
                  </Link>
                </p>
              )}
            </article>
          ))}
        </>
      )}
      {scope !== "article" && data.reactions.length > 0 && (
        <>
          <h2 className="text-xl font-semibold">
            {t[7]} · {t[9]}
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {data.reactions.map((r) => (
              <article key={r.day} className="space-y-2 border rounded-xl p-4">
                {title(r)}
                <h3 className="font-semibold">
                  <Link
                    className="hover:underline"
                    href={`/${locale}/politics/parties/${r.partyId}`}
                  >
                    {r.party}
                  </Link>
                </h3>
                {r.speaker && (
                  <p className="text-sm">
                    {t[11]} ·{" "}
                    {scope === "person" ? (
                      r.speaker.name
                    ) : (
                      <Link
                        className="underline"
                        href={`/${locale}/politics/persons/${r.speaker.uuid}`}
                      >
                        {r.speaker.name}
                      </Link>
                    )}
                  </p>
                )}
                <p>{r.statement}</p>
                <Link
                  className="text-sm underline"
                  href={`/${locale}/politics?tab=journal&story=${r.story}`}
                >
                  {locale === "ru"
                    ? "Открыть инициативу"
                    : locale === "en"
                      ? "View motion"
                      : "查看提案"}{" "}
                  № {r.story}
                </Link>
                {r.peer && (
                  <p className="text-sm text-muted-foreground">
                    {t[12]} ·{" "}
                    <Link
                      className="underline"
                      href={`/${locale}/politics/persons/${r.peer.uuid}`}
                    >
                      {r.peer.name}
                    </Link>{" "}
                    ·{" "}
                    <Link
                      className="underline"
                      href={`/${locale}/news/${r.peer.day}`}
                    >
                      <CourseDate
                        lang={locale}
                        prefix={t[0]}
                        day={r.peer.day}
                      />
                    </Link>
                  </p>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
