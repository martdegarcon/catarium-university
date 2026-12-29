"use client";

import { useProfile } from "@/hooks/use-profile";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useEffect } from "react";
import { signOut, useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "next-themes";
import {
  MessageSquare,
  Sun,
  Moon,
  User,
  Settings,
  LogOut,
  ChevronUp,
  Globe,
} from "lucide-react";
import { useLanguageStore } from "@/stores/language-store";
import { useDictionary } from "@/hooks/use-dictionary";

export function UserMenu() {
  const { data: session } = useSession();
  const { data: profile } = useProfile();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { locale, setLocale } = useLanguageStore();
  const { dictionary, locale: currentLocale } = useDictionary();

  useEffect(() => {
    if (locale !== currentLocale) {
      setLocale(currentLocale);
    }
  }, [currentLocale, locale, setLocale]);

  if (!session?.user) return null;

  const handleSignOut = async () => {
    if (session.user.role === "teacher") {
      await fetch("/api/study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "preview", assignment: null }),
      }).catch(() => {});
    }
    await signOut({ redirect: false });
    window.location.href = `/${currentLocale}/login`;
  };

  const handleLanguageChange = async (nextLang: string) => {
    if (nextLang !== "ru" && nextLang !== "en" && nextLang !== "zh") return;
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "language", locale: nextLang }),
    }).catch(() => {});
    setLocale(nextLang);

    if (typeof window === "undefined") return;

    const segments = pathname.split("/");
    if (segments.length > 1) {
      segments[1] = nextLang;
    } else {
      segments.push(nextLang);
    }

    const nextPath = segments.join("/") || `/${nextLang}`;
    router.replace(nextPath + window.location.search + window.location.hash);
  };

  const fallbackInitial =
    dictionary.userMenu.fallbackName?.[0]?.toUpperCase() ?? "U";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton className="data-[active=true]:bg-sidebar-accent data-[state=open]:bg-sidebar-accent">
              <Avatar>
                <AvatarImage src={profile?.avatar ?? undefined} alt="" />
                <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground">
                  {(profile?.givenName ||
                    session.user.login)?.[0]?.toUpperCase() || fallbackInitial}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">
                  {profile?.givenName
                    ? profile.givenName + " " + profile.surname
                    : session.user.login || dictionary.userMenu.fallbackName}
                </span>
                <span className="truncate text-xs">
                  {session.user.email || session.user.login}
                </span>
              </div>
              <ChevronUp className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            align="end"
            side="top"
          >
            <DropdownMenuItem
              onSelect={() =>
                router.push(
                  "/" +
                    currentLocale +
                    (session.user.role === "student"
                      ? "/homework"
                      : session.user.role === "admin"
                        ? "/admin"
                        : "/study"),
                )
              }
            >
              <User className="mr-2 h-4 w-4" />
              <span>
                {session.user.role === "student"
                  ? dictionary.navigation.studentDashboard
                  : dictionary.userMenu.profile}
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => router.push("/" + currentLocale + "/settings")}
            >
              <Settings className="mr-2 h-4 w-4" />
              <span>{dictionary.userMenu.settings}</span>
            </DropdownMenuItem>
            {session.user.role !== "admin" && (
              <DropdownMenuItem
                onSelect={() => router.push("/" + currentLocale + "/feedback")}
              >
                <MessageSquare className="mr-2 h-4 w-4" />
                <span>
                  {
                    { ru: "Обратная связь", en: "Feedback", zh: "反馈" }[
                      currentLocale
                    ]
                  }
                </span>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Sun className="mr-2 h-4 w-4 dark:hidden" />
                <Moon className="mr-2 hidden h-4 w-4 dark:block" />
                <span>{dictionary.sidebar.theme.label}</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup
                  value={theme ?? "system"}
                  onValueChange={setTheme}
                >
                  {(["light", "dark", "system"] as const).map((value) => (
                    <DropdownMenuRadioItem key={value} value={value}>
                      {dictionary.sidebar.theme.options[value]}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Globe className="mr-2 h-4 w-4" />
                <span>{dictionary.userMenu.language.label}</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuLabel>
                  {dictionary.userMenu.language.description}
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={locale}
                  onValueChange={handleLanguageChange}
                >
                  <DropdownMenuRadioItem value="ru">
                    {dictionary.userMenu.language.ru}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="en">
                    {dictionary.userMenu.language.en}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="zh">
                    {dictionary.userMenu.language.zh}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>{dictionary.userMenu.logout}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
