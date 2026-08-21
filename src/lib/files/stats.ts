import { db } from "@/lib/db";
import { getStorageUsedBytes } from "@/lib/files/quota";
import { FREE_TIER_QUOTA_BYTES } from "@/lib/validations/file.schema";

export type FileStats = {
  fileCount: number;
  storageUsedBytes: number;
  storageQuotaBytes: number;
};

export async function getFileStats(ownerId: string): Promise<FileStats> {
  // fileCount reflects active (non-trashed) files - what "My Files" actually
  // shows. storageUsedBytes stays the true total including trash, since
  // trashed files still occupy S3 storage and still count against quota
  // until they're permanently deleted.
  const [fileCount, storageUsedBytes] = await Promise.all([
    db.file.count({ where: { ownerId, status: "UPLOADED", deletedAt: null } }),
    getStorageUsedBytes(ownerId),
  ]);

  return {
    fileCount,
    storageUsedBytes: Number(storageUsedBytes),
    storageQuotaBytes: FREE_TIER_QUOTA_BYTES,
  };
}
