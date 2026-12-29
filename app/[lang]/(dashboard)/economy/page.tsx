import { courseDate, calendarLabel } from "@/lib/course-calendar";
import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { authOptions } from "@/lib/server/auth";
import { labor } from "@/lib/server/labor";
import { scopedRows } from "@/lib/server/release-data";
import { studyContext } from "@/lib/server/study";
import type { Locale } from "@/app/[lang]/dictionaries";

export default async function Economy({
  params,
  searchParams,
}: {
  params: Promise<{ lang: Locale }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = (await getServerSession(authOptions))?.user;
  if (!user || user.role === "admin") notFound();
  const { lang } = await params;
  const t = (ru: string, en: string, zh: string) =>
    lang === "ru" ? ru : lang === "zh" ? zh : en;
  const { active } = await studyContext(user.id);
  const day = active?.news_day ?? 1;
  const start = active?.calendarStart;
  const label = (d: number) =>
    start ? calendarLabel(courseDate(start, d), lang) : d;
  const { companies } = await labor(user.id, lang);
  const tab = (await searchParams).tab;
  const mode = tab === "output" || tab === "links" ? tab : "finance";
  const records = await scopedRows(
    active?.group_id,
    day,
    lang,
    "select company_id,day,product,quantity,unit,resource,funding,partner_id,relation from campus.production where day<=$1 order by day desc,product",
    [day],
  );
  const number = (n: unknown) =>
    n == null
      ? "—"
      : Number(n).toLocaleString(lang, { maximumFractionDigits: 3 });
  const link = (id: string) => (
    <Link
      className="font-medium underline underline-offset-4"
      href={"/" + lang + "/labor-market/companies/" + id}
    >
      {String(companies.get(id)?.name ?? "—")}
    </Link>
  );
  const titles = {
    finance: t("Финансы", "Finances", "财务"),
    output: t(
      "Производство и ресурсы",
      "Production and resources",
      "生产与资源",
    ),
    links: t("Связи компаний", "Business relationships", "企业关系"),
  };
  const company = t("Компания", "Company", "公司"),
    date = start ? t("Дата", "Date", "日期") : t("День", "Day", "教学日");
  const columns =
    mode === "finance"
      ? [
          company,
          t("Отрасль", "Industry", "行业"),
          t("Регион", "Region", "地区"),
          t("Уставный капитал", "Share capital", "注册资本"),
          t("Чистая прибыль", "Net profit", "净利润"),
          t("Баланс", "Balance", "余额"),
        ]
      : mode === "output"
        ? [
            date,
            company,
            t("Продукция и услуги", "Goods and services", "产品和服务"),
            t("Объём за месяц", "Monthly output", "月产量"),
            t("Ресурс", "Resource", "资源"),
            t("Финансирование за месяц", "Monthly funding", "月资金"),
          ]
        : [
            date,
            company,
            t("Контрагент", "Partner", "合作方"),
            t("Вид связи", "Relationship", "业务关系"),
          ];
  const data =
    mode === "finance"
      ? [...companies].map(([id, c]) => [
          link(id),
          String(c.description ?? "").split(" · ")[0],
          String(c.description ?? "").split(" · ")[1],
          number(c.authorized_capital),
          number(c.net_profit),
          number(c.balance),
        ])
      : mode === "output"
        ? records.map((r) => [
            label(r.day),
            link(r.company_id),
            r.product,
            number(r.quantity) + " " + (r.unit ?? ""),
            r.resource ?? "—",
            number(r.funding),
          ])
        : records
            .filter((r) => r.partner_id)
            .map((r) => [
              label(r.day),
              link(r.company_id),
              link(r.partner_id),
              r.relation,
            ]);
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold">
        {t("Экономика", "Economy", "经济")}
      </h1>
      <nav className="flex gap-6 border-b">
        {Object.entries(titles).map(([key, val]) => (
          <Link
            key={key}
            href={"?tab=" + key}
            className={
              "pb-3 font-medium border-b-2 " +
              (mode === key
                ? "border-foreground"
                : "border-transparent text-muted-foreground")
            }
          >
            {val}
          </Link>
        ))}
      </nav>
      <p className="text-sm text-muted-foreground">
        {start
          ? t("Модельные данные ·", "Model data ·", "模拟数据 ·")
          : t(
              "Модельные данные · Учебный день",
              "Model data · Study day",
              "模拟数据 · 教学日",
            )}{" "}
        {label(day)} · {t("Суммы в KAT", "Amounts in KAT", "金额单位 KAT")}
      </p>
      <div className="rounded-xl border overflow-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted">
            <tr>
              {columns.map((label) => (
                <th className="p-4" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((r, i) => (
              <tr key={i} className="border-t hover:bg-muted/40">
                {r.map((v, j) => (
                  <td className="p-4 tabular-nums" key={j}>
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
