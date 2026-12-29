export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh w-full flex-col items-center justify-center px-4 py-6 sm:py-10">
      {children}
    </main>
  );
}
