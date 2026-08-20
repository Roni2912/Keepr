"use client";

import { Files, Share2, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStats } from "@/components/dashboard/StatsContext";
import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/format";
import { usagePercent } from "@/lib/files/usage";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "My Files", icon: Files },
  { href: "/dashboard/shared", label: "Shared", icon: Share2 },
  { href: "/dashboard/trash", label: "Trash", icon: Trash2 },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === "/dashboard" || pathname.startsWith("/dashboard/folder");
  }
  return pathname === href;
}

export function Sidebar() {
  const pathname = usePathname();
  const { stats } = useStats();
  const percent = usagePercent(stats);

  return (
    <div className="flex w-full shrink-0 flex-col gap-2 sm:h-full sm:w-56">
      <nav
        aria-label="Dashboard navigation"
        className="hidden w-full shrink-0 flex-col gap-1 py-2 sm:flex"
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <nav
        aria-label="Dashboard navigation"
        className="flex shrink-0 items-center gap-1 overflow-x-auto sm:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden flex-col gap-2 px-3 py-2 sm:flex">
        <Progress value={percent} className="w-full" />
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{stats.fileCount}</span>{" "}
          {stats.fileCount === 1 ? "file" : "files"}
          <br />
          {formatBytes(stats.storageUsedBytes)} of {formatBytes(stats.storageQuotaBytes)} used
        </p>
      </div>
      <p className="px-1 text-xs text-muted-foreground sm:hidden">
        <span className="font-medium text-foreground">{stats.fileCount}</span>{" "}
        {stats.fileCount === 1 ? "file" : "files"} &middot; {formatBytes(stats.storageUsedBytes)}{" "}
        of {formatBytes(stats.storageQuotaBytes)} used
      </p>
    </div>
  );
}
