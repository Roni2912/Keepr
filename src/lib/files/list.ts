import { db } from "@/lib/db";
import { toPublicFileWithPreview } from "@/lib/files/preview";
import { getStorageUsedBytes } from "@/lib/files/quota";
import { FREE_TIER_QUOTA_BYTES } from "@/lib/validations/file.schema";

const sortToOrderBy = {
  name: { originalName: "asc" as const },
  date: { createdAt: "desc" as const },
  size: { sizeBytes: "desc" as const },
};

export type ListFilesParams = {
  ownerId: string;
  cursor?: string;
  limit: number;
  q?: string;
  sort: "name" | "date" | "size";
};

export async function listFiles(params: ListFilesParams) {
  const [files, fileCount, storageUsedBytes] = await Promise.all([
    db.file.findMany({
      where: {
        ownerId: params.ownerId,
        status: "UPLOADED",
        ...(params.q ? { originalName: { contains: params.q, mode: "insensitive" as const } } : {}),
      },
      orderBy: sortToOrderBy[params.sort],
      take: params.limit + 1,
      ...(params.cursor ? { cursor: { id: params.cursor }, skip: 1 } : {}),
    }),
    db.file.count({ where: { ownerId: params.ownerId, status: "UPLOADED" } }),
    getStorageUsedBytes(params.ownerId),
  ]);

  const hasMore = files.length > params.limit;
  const page = hasMore ? files.slice(0, params.limit) : files;

  return {
    files: await Promise.all(page.map(toPublicFileWithPreview)),
    nextCursor: hasMore ? page[page.length - 1].id : null,
    stats: {
      fileCount,
      storageUsedBytes: Number(storageUsedBytes),
      storageQuotaBytes: FREE_TIER_QUOTA_BYTES,
    },
  };
}
