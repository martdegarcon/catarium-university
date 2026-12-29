import type { Metadata } from "next";

import { headers } from "next/headers";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ReactQueryProvider } from "@/components/providers/react-query-provider";

async function pageLanguage() {
  const lang = (await headers()).get("x-catarium-locale");
  return lang === "en" || lang === "zh" ? lang : "ru";
}

export async function generateMetadata(): Promise<Metadata> {
  const description = {
    ru: "Информационно-аналитическая платформа",
    en: "Information and analysis platform",
    zh: "信息分析平台",
  };
  return { title: "Catarium", description: description[await pageLanguage()] };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={await pageLanguage()} suppressHydrationWarning>
      <body className={"antialiased"}>
        <ReactQueryProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}
          </ThemeProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}
