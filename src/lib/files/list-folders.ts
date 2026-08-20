import { db } from "@/lib/db";
import { toPublicFolder } from "@/lib/files/public-folder";

export async function listFolders(ownerId: string, scope: "active" | "trash" = "active") {
  const folders = await db.folder.findMany({
    where: {
      ownerId,
      deletedAt: scope === "trash" ? { not: null } : null,
    },
    orderBy: { name: "asc" },
  });
  return folders.map(toPublicFolder);
}
