import { EditionForm } from "./homework/edition-form";
import { readingEdition } from "@/lib/server/release-data";
import { CalendarProvider } from "@/components/features/course-date";
import { studyContext } from "@/lib/server/study";
import { VariantBanner } from "@/components/features/sidebar/variant-banner";
import { authOptions } from "@/lib/server/auth";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { DashboardLayout } from "../dashboard-layout";

export default async function DashboardLayoutWrapper({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const session = await getServerSession(authOptions);
  const { lang } = await params;

  if (!session) {
    redirect(`/${lang}/login`);
  }

  if (session.user.role === "admin")
    return <DashboardLayout session={session}>{children}</DashboardLayout>;
  const { role, active } = await studyContext(session.user.id);
  session.user.role = role;
  const saved = await readingEdition();
  return (
    <DashboardLayout session={session}>
      {active && (
        <VariantBanner
          lang={lang}
          teacher={role === "teacher"}
          name={active.name}
          login={active.login}
          number={active.variant_no}
          term={active.term}
        />
      )}
      {saved && (
        <EditionForm
          lang={lang}
          work={saved.work}
          day={saved.day}
          first={saved.first}
          last={saved.last}
          origin={saved.origin}
        />
      )}
      <CalendarProvider value={active?.calendarStart}>
        {children}
      </CalendarProvider>
    </DashboardLayout>
  );
}
