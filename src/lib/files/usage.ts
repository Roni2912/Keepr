import type { FileStats } from "@/lib/files/stats";

// Floor to a visible sliver so near-zero usage doesn't look like an empty/broken bar.
export function usagePercent(stats: FileStats): number {
  if (stats.storageUsedBytes <= 0) return 0;
  return Math.max(
    2,
    Math.min(100, Math.round((stats.storageUsedBytes / stats.storageQuotaBytes) * 100)),
  );
}
