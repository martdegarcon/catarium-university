import { validSession } from "@/lib/server/access";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const locales = ["ru", "en", "zh"];
const defaultLocale = "ru";

// Определяем язык браузера
function getLocale(request: Request) {
  const acceptLanguage = request.headers.get("accept-language") || "";

  if (acceptLanguage.includes("ru")) return "ru";
  if (acceptLanguage.includes("zh")) return "zh";
  if (acceptLanguage.includes("en")) return "en";

  return defaultLocale;
}

export async function proxy(request: NextRequest) {
  const url = new URL(request.url);
  const { pathname } = url;

  // Пропускаем статические файлы (изображения, иконки и т.д.)
  if (
    pathname.startsWith("/image/") ||
    pathname.startsWith("/icons/") ||
    /\.(svg|png|jpg|jpeg|gif|webp|ico)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  // ============ 1. ЛОКАЛИ ============
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`,
  );

  // Если локаль отсутствует → редиректим и выходим (важно!)
  if (!pathnameHasLocale) {
    const locale = getLocale(request);

    url.pathname = `/${locale}${pathname}`;
    return NextResponse.redirect(url);
  }

  // ============ 2. ОПРЕДЕЛЯЕМ ТЕКУЩУЮ ЛОКАЛЬ ============
  const lang = pathname.split("/")[1];

  // ============ 3. ПРОВЕРКА АВТОРИЗАЦИИ ============
  const token = await getToken({
    req: request,
    decode: validSession,
    secret: process.env.NEXTAUTH_SECRET,
  });

  const isAuthPage =
    pathname.startsWith(`/${lang}/login`) ||
    pathname.startsWith(`/${lang}/register`) ||
    pathname.startsWith(`/${lang}/forgot-password`) ||
    pathname.startsWith(`/${lang}/reset-password`);

  // Если пользователь НЕ авторизован и НЕ на auth-странице → отправляем на /login
  if (!token && !isAuthPage) {
    url.pathname = `/${lang}/login`;
    return NextResponse.redirect(url);
  }

  // Если пользователь авторизован и пытается зайти на login/register → на главную
  if (token && isAuthPage && !pathname.endsWith("/reset-password")) {
    url.pathname = `/${lang}/study`;
    return NextResponse.redirect(url);
  }

  if (
    token?.role === "admin" &&
    !["admin", "settings", "reset-password"].includes(pathname.split("/")[2])
  ) {
    url.pathname = "/" + lang + "/admin";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const headers = new Headers(request.headers);
  headers.set("x-catarium-locale", lang);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Исключаем статические файлы из обработки middleware
  // Проверка расширений файлов делается внутри middleware, здесь только базовые пути
  matcher: ["/((?!_next|api|favicon.ico|image|icons).*)"],
};
