import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { ValidationError } from "@/lib/errors";
import { getOwnedFolder } from "@/lib/files/get-owned-folder";
import { withRequestLogging } from "@/lib/logger";
import { deleteObject } from "@/lib/s3/object";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  return withRequestLogging(request, "folders.deletePermanent", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      const folder = await getOwnedFolder(id, user.id);

      if (!folder.deletedAt) {
        throw new ValidationError("Folder must be in trash before it can be permanently deleted");
      }

      const files = await db.file.findMany({ where: { folderId: id } });
      for (const file of files) {
        await deleteObject(file.storageKey);
      }

      await db.$transaction([
        db.file.deleteMany({ where: { folderId: id } }),
        db.folder.delete({ where: { id } }),
      ]);

      return ok({ success: true }, { message: "Folder permanently deleted" });
    } catch (error) {
      return fail(error);
    }
  });
}
