import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { getOwnedFolder } from "@/lib/files/get-owned-folder";
import { toPublicFolder } from "@/lib/files/public-folder";
import { withRequestLogging } from "@/lib/logger";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withRequestLogging(request, "folders.restore", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      await getOwnedFolder(id, user.id);

      const [updated] = await db.$transaction([
        db.folder.update({ where: { id }, data: { deletedAt: null } }),
        db.file.updateMany({ where: { folderId: id }, data: { deletedAt: null } }),
      ]);

      return ok({ folder: toPublicFolder(updated) }, { message: "Restored" });
    } catch (error) {
      return fail(error);
    }
  });
}
