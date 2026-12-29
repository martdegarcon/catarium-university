import { useSession } from "next-auth/react";
import Link from "next/link";
import { useState, useId } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  ClipboardList,
  GraduationCap,
  Home,
  Briefcase,
  ChevronDown,
  type LucideIcon,
  Shield,
  Newspaper,
  Orbit,
  PanelLeftClose,
} from "lucide-react";
import { useDictionary } from "@/hooks/use-dictionary";
import { UserMenu } from "./user-menu";

type TopicLink = { title: string; path: string; active: boolean };
function Topic({
  title,
  icon: Icon,
  items,
}: {
  title: string;
  icon: LucideIcon;
  items: TopicLink[];
}) {
  const id = useId();
  const { state, setOpen } = useSidebar();
  const current = items.some((item) => item.active);
  const [expanded, expand] = useState(current);
  const shown = state !== "collapsed" && expanded;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={title}
        aria-expanded={shown}
        aria-controls={id}
        isActive={current && !shown}
        onClick={() => {
          if (state === "collapsed") setOpen(true);
          expand(!shown);
        }}
      >
        <Icon />
        <span>{title}</span>
        <ChevronDown
          className={
            "ml-auto transition-transform " + (shown ? "" : "-rotate-90")
          }
        />
      </SidebarMenuButton>
      <div id={id} hidden={!shown}>
        <SidebarMenuSub>
          {items.map((item) => (
            <SidebarMenuSubItem key={item.path}>
              <SidebarMenuSubButton asChild isActive={item.active}>
                <Link
                  href={item.path}
                  aria-current={item.active ? "page" : undefined}
                >
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </div>
    </SidebarMenuItem>
  );
}
function Topics({ teacher }: { teacher: boolean }) {
  const { locale, dictionary } = useDictionary();
  const nav = dictionary.navigation;
  const market = dictionary.pages.laborMarket.tabs;
  const path = usePathname().slice(locale.length + 1);
  const tab = useSearchParams().get("tab");
  const t = (ru: string, en: string, zh: string) => ({ ru, en, zh })[locale];
  const link = (
    title: string,
    url: string,
    active = path === url || path.startsWith(url + "/"),
  ) => ({ title, path: "/" + locale + url, active });
  const section = path.split("/")[1];
  const selected =
    section === "labor-market"
      ? path.split("/")[2] || tab || (teacher ? "home" : "news")
      : section === "vacancies"
        ? "vacancies"
        : "";
  const topics = [
    {
      title: teacher ? t("Обучение", "Teaching", "教学") : nav.studentDashboard,
      icon: teacher ? GraduationCap : ClipboardList,
      items: teacher
        ? [
            link(
              nav.study,
              "/study",
              section === "study" && !path.includes("/materials"),
            ),
            link(
              t("Материалы курса", "Course materials", "课程资料"),
              "/study/materials",
              section === "study" && path.includes("/materials"),
            ),
            link(nav.homework, "/homework"),
          ]
        : [link(nav.studentDashboard, "/homework")],
    },
    {
      title: nav.catarium,
      icon: Orbit,
      items: [
        link(t("О стране", "About the country", "国家概况"), "/catarium"),
        link(nav.politics, "/politics"),
        link(t("Экономика", "Economy", "经济"), "/economy"),
        link(t("Университеты", "Universities", "高校"), "/universities"),
      ],
    },
    {
      title: t("Медиа", "Media", "媒体"),
      icon: Newspaper,
      items: [
        link(
          t("Новостная лента", "News feed", "新闻动态"),
          "/news",
          section === "news" && !path.startsWith("/news/social"),
        ),
        link(
          t("Блоги и соцсети", "Blogs and social media", "博客与社交媒体"),
          "/news/social",
        ),
      ],
    },
    {
      title: nav.work,
      icon: Briefcase,
      items: [
        ...(teacher
          ? [link(market.home, "/labor-market", selected === "home")]
          : []),
        link(
          market.vacancies,
          "/labor-market?tab=vacancies",
          selected === "vacancies",
        ),
        link(
          market.companies,
          "/labor-market?tab=companies",
          selected === "companies",
        ),
        link(
          t("Новости рынка труда", "Labor market news", "就业市场动态"),
          "/labor-market?tab=news",
          selected === "news",
        ),
      ],
    },
  ];
  return (
    <>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={!path || path === "/"}
          tooltip={nav.home}
        >
          <Link href={"/" + locale}>
            <Home />
            <span>{nav.home}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      {topics.map((topic) =>
        topic.items.length === 1 ? (
          <SidebarMenuItem key={topic.title}>
            <SidebarMenuButton
              asChild
              isActive={topic.items[0].active}
              tooltip={topic.title}
            >
              <Link
                href={topic.items[0].path}
                aria-current={topic.items[0].active ? "page" : undefined}
              >
                <topic.icon />
                <span>{topic.title}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : (
          <Topic
            key={topic.title + topic.items.some((item) => item.active)}
            {...topic}
          />
        ),
      )}
    </>
  );
}

function BrandMenuItem({ label, href }: { label: string; href: string }) {
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild tooltip={label}>
        <Link href={href}>
          {isCollapsed ? (
            <div className="flex size-8 items-center justify-center rounded-md text-sidebar-primary-foreground text-base font-bold">
              C
            </div>
          ) : (
            <span className="text-base font-semibold">{label}</span>
          )}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function CollapseMenuItem({
  collapseLabel,
  expandLabel,
}: {
  collapseLabel: string;
  expandLabel: string;
}) {
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        onClick={toggleSidebar}
        tooltip={isCollapsed ? expandLabel : collapseLabel}
      >
        <PanelLeftClose
          className={isCollapsed ? "rotate-180 transition-transform" : ""}
        />
        <span>{isCollapsed ? expandLabel : collapseLabel}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { dictionary, locale } = useDictionary();

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarMenu className="px-2 py-2">
          <BrandMenuItem label={dictionary.app.brand} href={`/${locale}`} />
          <CollapseMenuItem
            collapseLabel={dictionary.sidebar.collapse}
            expandLabel={dictionary.sidebar.expand}
          />
        </SidebarMenu>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {session?.user.role === "admin" ? (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/" + locale + "/admin"}
                  >
                    <Link href={"/" + locale + "/admin"}>
                      <Shield />
                      <span>
                        {
                          {
                            ru: "Администрирование",
                            en: "Administration",
                            zh: "管理",
                          }[locale]
                        }
                      </span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ) : (
                <Topics teacher={session?.user.role === "teacher"} />
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator />
        <UserMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
