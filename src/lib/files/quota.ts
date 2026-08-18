import { db } from "@/lib/db";
import { FREE_TIER_QUOTA_BYTES } from "@/lib/validations/file.schema";

export async function getStorageUsedBytes(userId: string): Promise<bigint> {
  const result = await db.file.aggregate({
    where: { ownerId: userId, status: "UPLOADED" },
    _sum: { sizeBytes: true },
  });
  return result._sum.sizeBytes ?? BigInt(0);
}

export async function hasQuotaFor(userId: string, additionalBytes: number): Promise<boolean> {
  const used = await getStorageUsedBytes(userId);
  return used + BigInt(additionalBytes) <= BigInt(FREE_TIER_QUOTA_BYTES);
}
