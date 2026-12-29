import Link from "next/link";
import {
  ArrowUpRight,
  BookOpenCheck,
  ChartNoAxesCombined,
  CalendarDays,
} from "lucide-react";
import { useDictionary } from "@/hooks/use-dictionary";

export function CourseActions({ group }: { group: string }) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "ru" ? ru : locale === "zh" ? zh : en;
  const study = "/" + locale + "/study";
  const card =
    "flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-left text-sm hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";
  const actions = [
    {
      Icon: CalendarDays,
      label: t("Учебный план", "Study plan", "学习计划"),
      detail: t(
        "Назначить работы по расписанию.",
        "Schedule assignments.",
        "安排作业。",
      ),
      href: "/" + locale + "/homework/plan?group=" + group,
    },
    {
      Icon: BookOpenCheck,
      label: t("Выдать задание", "Assign work", "布置作业"),
      detail: t(
        "Выбрать работу по теме, задание по реестру или создать своё.",
        "Pick a topic, a registry exercise or create your own.",
        "选择主题、名册练习或自建作业。",
      ),
      href: "/" + locale + "/homework?group=" + group,
    },
    {
      Icon: ChartNoAxesCombined,
      label: t("Настроить кризис", "Set up a crisis", "设置危机"),
      detail: t(
        "Посмотреть, как изменятся вакансии, оплата и новости. Запуск после подтверждения.",
        "Review jobs, pay and news. Launch requires confirmation.",
        "预览职位、薪资和新闻的变化，确认后启动。",
      ),
      href: study + "?group=" + group + "&events=crisis",
    },
  ];
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {actions.map(({ Icon, label, detail, href }) => {
        const content = (
          <>
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="grow">
              <span className="flex items-center justify-between gap-2 font-medium">
                {label}
                <ArrowUpRight className="size-4 shrink-0" aria-hidden />
              </span>
              <span className="sr-only">{detail}</span>
            </span>
          </>
        );
        return (
          <Link key={href} className={card} title={detail} href={href}>
            {content}
          </Link>
        );
      })}
    </div>
  );
}
