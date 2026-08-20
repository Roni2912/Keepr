import type { Folder } from "@/generated/prisma";

export function toPublicFolder(folder: Folder) {
  return {
    id: folder.id,
    name: folder.name,
    deletedAt: folder.deletedAt,
    createdAt: folder.createdAt,
    updatedAt: folder.updatedAt,
  };
}

export type PublicFolder = ReturnType<typeof toPublicFolder>;
