import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";

export async function getOwnedFile(fileId: string, userId: string) {
  const file = await db.file.findUnique({ where: { id: fileId } });
  if (!file || file.ownerId !== userId) {
    throw new NotFoundError("File not found");
  }
  return file;
}
