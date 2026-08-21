import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { UserMenu } from "@/components/auth/UserMenu";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { StatsProvider } from "@/components/dashboard/StatsContext";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getFileStats } from "@/lib/files/stats";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  // Middleware already checks the access token's validity, but not against
  // the database - this is the source-of-truth check for whether the user
  // (and their session) still actually exists.
  if (!user) redirect("/login");

  const initialStats = await getFileStats(user.id);

  return (
    <StatsProvider initialStats={initialStats}>
      <div className="flex h-dvh flex-col overflow-hidden bg-secondary/40">
        <header className="flex shrink-0 items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
          <Link href="/dashboard" className="transition-opacity hover:opacity-80">
            <Logo className="text-xl" markClassName="h-7 w-7" />
          </Link>
          <UserMenu user={user} />
        </header>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 px-2 pb-2 sm:flex-row sm:gap-3 sm:px-4 sm:pb-4">
          <Sidebar />
          <main className="min-h-0 min-w-0 flex-1 overflow-hidden rounded-lg bg-background shadow-sm ring-1 ring-foreground/10">
            <div className="dashboard-scroll h-full overflow-y-auto overflow-x-hidden">
              {children}
            </div>
          </main>
        </div>
      </div>
    </StatsProvider>
  );
}
