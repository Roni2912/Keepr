import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";

export async function getOwnedFolder(folderId: string, userId: string) {
  const folder = await db.folder.findUnique({ where: { id: folderId } });
  if (!folder || folder.ownerId !== userId) {
    throw new NotFoundError("Folder not found");
  }
  return folder;
}
