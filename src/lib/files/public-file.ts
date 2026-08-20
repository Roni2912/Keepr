import type { File as PrismaFile } from "@/generated/prisma";

export function toPublicFile(file: PrismaFile) {
  return {
    id: file.id,
    name: file.originalName,
    mimeType: file.mimeType,
    sizeBytes: Number(file.sizeBytes),
    visibility: file.visibility,
    status: file.status,
    shareToken: file.visibility === "PUBLIC" ? file.shareToken : null,
    folderId: file.folderId,
    deletedAt: file.deletedAt,
    createdAt: file.createdAt,
    updatedAt: file.updatedAt,
  };
}

export type PublicFile = ReturnType<typeof toPublicFile>;
