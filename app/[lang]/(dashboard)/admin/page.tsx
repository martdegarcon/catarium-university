import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { authOptions } from "@/lib/server/auth";
import { Portal } from "@/components/features/portal";
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  if ((await getServerSession(authOptions))?.user.role !== "admin") notFound();
  return <Portal admin catalog={(await searchParams).tab === "catalog"} />;
}
