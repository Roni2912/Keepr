import { db } from "@/lib/db";
import { getStorageUsedBytes } from "@/lib/files/quota";
import { FREE_TIER_QUOTA_BYTES } from "@/lib/validations/file.schema";

export type FileStats = {
  fileCount: number;
  storageUsedBytes: number;
  storageQuotaBytes: number;
};

export async function getFileStats(ownerId: string): Promise<FileStats> {
  const [fileCount, storageUsedBytes] = await Promise.all([
    db.file.count({ where: { ownerId, status: "UPLOADED" } }),
    getStorageUsedBytes(ownerId),
  ]);

  return {
    fileCount,
    storageUsedBytes: Number(storageUsedBytes),
    storageQuotaBytes: FREE_TIER_QUOTA_BYTES,
  };
}
