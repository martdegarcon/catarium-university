"use client";
import Link, { useLinkStatus } from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  ChartColumn,
  FileCheck,
  FileSpreadsheet,
  Landmark,
  MessageSquareText,
  Newspaper,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import { useDictionary } from "@/hooks/use-dictionary";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { captions, type Section } from "@/lib/course-exchange";

const cards: Record<Section, [LucideIcon, string, string, string]> = {
  References: [
    Users,
    "Найти человека, скачать и сверить список. Анкеты меняет администратор.",
    "Search and compare the register. Admins edit profiles.",
    "查找并核对名单。管理员修改人物资料。",
  ],
  Companies: [
    Building2,
    "Изменить штат, зарплату, прибыль или баланс.",
    "Edit headcount, salaries, profit or balance.",
    "修改人数、工资、利润或余额。",
  ],
  News: [
    Newspaper,
    "Загрузить свою ленту из Excel или исправить готовые новости.",
    "Import a feed from Excel or edit course news.",
    "从 Excel 导入新闻或编辑课程新闻。",
  ],
  Posts: [
    MessageSquareText,
    "Добавить пост или исправить текст в блоге, VK или Telegram.",
    "Add or edit a blog, VK or Telegram post.",
    "添加或编辑博客、VK 或 Telegram 帖子。",
  ],
  Jobs: [
    BriefcaseBusiness,
    "Добавить вакансию, указать сроки, требования и оплату.",
    "Add jobs, dates, requirements and pay.",
    "添加职位、日期、要求和薪资。",
  ],
  LaborNews: [
    ChartColumn,
    "Исправить публикации о найме и рынке труда.",
    "Edit recruitment and labor market coverage.",
    "修改招聘与劳动力市场新闻。",
  ],
  Production: [
    Warehouse,
    "Обновить выпуск продукции, финансирование и партнёров.",
    "Edit production, funding and partners.",
    "修改产量、资金与合作伙伴。",
  ],
  materials: [
    FileSpreadsheet,
    "Скачать или загрузить материалы всех шести разделов в одной книге.",
    "Use one workbook for all six content sections.",
    "使用一份工作簿管理六个内容板块。",
  ],
  Tasks: [
    BookOpen,
    "Изменить условие, учебные дни и формат сдачи.",
    "Edit instructions, days and submission formats.",
    "编辑说明、教学日和提交格式。",
  ],
  Metrics: [
    ChartColumn,
    "Задать показатели для расчёта по варианту студента.",
    "Set metrics for each student variant.",
    "设置每个学生版本的指标。",
  ],
  Facts: [
    FileCheck,
    "Указать, что проверить в отчёте и где искать подтверждение.",
    "Define review criteria and sources.",
    "设置审核标准和来源。",
  ],
  templates: [
    Landmark,
    "Скачать или загрузить задания и правила проверки вместе.",
    "Use a single workbook for tasks and review rules.",
    "作业和审核规则共用一份工作簿。",
  ],
};
const headings: Partial<Record<Section, [string, string, string]>> = {
  References: ["Политики", "Politicians", "政治人物"],
  Companies: ["Компании и финансы", "Companies and finances", "企业与财务"],
  Posts: ["Блоги и соцсети", "Blogs and social media", "博客与社交媒体"],
  Production: ["Производство", "Production", "生产"],
  materials: ["Материалы одним XLSX", "All course materials", "课程资料工作簿"],
  Tasks: ["Условия заданий", "Assignments", "作业"],
  Metrics: ["Расчёты", "Calculations", "计算"],
  Facts: ["Критерии проверки", "Review criteria", "审核标准"],
  templates: ["Задания одним XLSX", "Assignment workbook", "作业工作簿"],
};
export const titleFor = (section: Section) =>
  headings[section] ?? captions[section];
function Arrow() {
  const { pending } = useLinkStatus();
  const { locale } = useDictionary();
  return pending ? (
    <Spinner
      aria-label={
        locale === "ru"
          ? "Загрузка раздела"
          : locale === "zh"
            ? "正在加载"
            : "Loading section"
      }
      className="size-4"
    />
  ) : (
    <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
  );
}
export function SectionCards({
  group,
  name,
  standalone = false,
}: {
  group: string;
  name: string;
  standalone?: boolean;
}) {
  const { locale } = useDictionary();
  const t = (ru: string, en: string, zh: string) =>
    locale === "ru" ? ru : locale === "zh" ? zh : en;
  const base = "/" + locale + "/study/" + group + "/materials";
  const title = t(
    "Обмен XLSX и CSV",
    "XLSX and CSV exchange",
    "XLSX 和 CSV 交换",
  );
  function grid(items: Section[]) {
    return (
      <div className="grid gap-3 @lg:grid-cols-2 @min-[58rem]:grid-cols-4">
        {items.map((key) => {
          const [Icon, ru, en, zh] = cards[key];
          return (
            <Link
              key={key}
              prefetch={false}
              href={base + "/exchange?section=" + key}
              data-exchange-section={key}
              className="group flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-4 transition-colors hover:border-teal-600/60 hover:bg-teal-600/5 focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <span className="mb-1 flex items-center justify-between gap-3">
                <span className="grid size-9 place-items-center rounded-lg bg-teal-500/10 text-teal-800 dark:text-teal-300">
                  <Icon className="size-5" />
                </span>
                <Arrow />
              </span>
              <span className="font-semibold leading-5">
                {t(...titleFor(key))}
              </span>
              <span className="text-sm leading-5 text-muted-foreground">
                {t(ru, en, zh)}
              </span>
            </Link>
          );
        })}
      </div>
    );
  }
  return (
    <section className="@container mx-auto w-full max-w-6xl space-y-4">
      {standalone ? (
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">{name}</p>
            <h1 className="mt-1 text-3xl font-bold">{title}</h1>
          </div>
          <Button variant="outline" asChild>
            <Link href={base}>
              <ArrowLeft />
              {t("Материалы курса", "Course materials", "课程资料")}
            </Link>
          </Button>
        </header>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">
            {t(
              "Что вы хотите изменить?",
              "What would you like to edit?",
              "您想修改什么？",
            )}
          </h2>
          <Button asChild variant="outline">
            <Link
              className="inline-flex items-center gap-2 hover:text-teal-700 dark:hover:text-teal-300"
              href={base + "/exchange"}
            >
              {title}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      )}
      <p className="text-sm text-muted-foreground">
        {t(
          "Материалы уже загружены. Для правки публикации откройте «Новости» или «Блоги и соцсети» и нажмите «Изменить на сайте». Для массовых правок выберите XLSX и CSV.",
          "Open News or Blogs and social media and choose Edit online to change a publication. Use XLSX and CSV for bulk changes.",
          "打开新闻或博客与社交媒体，选择在线编辑。使用 XLSX 和 CSV 批量修改。",
        )}
      </p>
      <Link
        href={base + "/news"}
        prefetch={false}
        className="group flex items-center gap-4 rounded-xl border border-teal-600/35 bg-teal-500/5 p-4 hover:bg-teal-500/10"
      >
        <FileSpreadsheet className="size-6 shrink-0 text-teal-700 dark:text-teal-300" />
        <span className="flex flex-1 flex-col gap-1">
          <strong>
            {t(
              "Свои новости из Excel",
              "Import news from Excel",
              "从 Excel 导入新闻",
            )}
          </strong>
          <span className="text-sm text-muted-foreground">
            {t(
              "Выберите, какие числа менять у студентов, сравните два варианта и задайте расписание.",
              "Choose numbers to vary, compare two students and schedule the feed.",
              "选择要变化的数字，对比两个版本并安排发布时间。",
            )}
          </span>
        </span>
        <Arrow />
      </Link>
      {grid([
        "References",
        "Companies",
        "News",
        "Posts",
        "Jobs",
        "LaborNews",
        "Production",
        "materials",
      ])}
      <h3 className="pt-2 font-semibold">
        {t("Задания и проверка", "Assignments and review", "作业与审核")}
      </h3>
      {grid(["Tasks", "Metrics", "Facts", "templates"])}
    </section>
  );
}
