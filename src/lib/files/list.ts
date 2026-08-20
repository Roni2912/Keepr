import { db } from "@/lib/db";
import { toPublicFileWithPreview } from "@/lib/files/preview";
import { getFileStats } from "@/lib/files/stats";

const sortToOrderBy = {
  name: { originalName: "asc" as const },
  date: { createdAt: "desc" as const },
  size: { sizeBytes: "desc" as const },
};

export type ListFilesScope = "active" | "shared" | "trash";

export type ListFilesParams = {
  ownerId: string;
  cursor?: string;
  limit: number;
  q?: string;
  sort: "name" | "date" | "size";
  scope?: ListFilesScope;
  folderId?: string;
};

function scopeWhere(scope: ListFilesScope, folderId?: string) {
  if (scope === "shared") return { deletedAt: null, visibility: "PUBLIC" as const };
  if (scope === "trash") return { deletedAt: { not: null } };
  return { deletedAt: null, folderId: folderId ?? null };
}

export async function listFiles(params: ListFilesParams) {
  const scope = params.scope ?? "active";

  const [files, stats] = await Promise.all([
    db.file.findMany({
      where: {
        ownerId: params.ownerId,
        status: "UPLOADED",
        ...scopeWhere(scope, params.folderId),
        ...(params.q ? { originalName: { contains: params.q, mode: "insensitive" as const } } : {}),
      },
      orderBy: sortToOrderBy[params.sort],
      take: params.limit + 1,
      ...(params.cursor ? { cursor: { id: params.cursor }, skip: 1 } : {}),
    }),
    getFileStats(params.ownerId),
  ]);

  const hasMore = files.length > params.limit;
  const page = hasMore ? files.slice(0, params.limit) : files;

  return {
    files: await Promise.all(page.map(toPublicFileWithPreview)),
    nextCursor: hasMore ? page[page.length - 1].id : null,
    stats,
  };
}
