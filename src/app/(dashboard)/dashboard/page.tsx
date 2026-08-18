import { getCurrentUser } from "@/lib/auth/current-user";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 px-6 py-20 text-center">
      <h1 className="font-display text-2xl font-semibold text-foreground">
        Welcome, {user?.name ?? user?.email}
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">
        File upload and organization are coming next, once storage
        credentials are connected. For now, this confirms your session and
        route protection are working end to end.
      </p>
    </div>
  );
}
