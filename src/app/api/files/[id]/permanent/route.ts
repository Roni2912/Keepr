import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { ValidationError } from "@/lib/errors";
import { getOwnedFile } from "@/lib/files/get-owned-file";
import { withRequestLogging } from "@/lib/logger";
import { deleteObject } from "@/lib/s3/object";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  return withRequestLogging(request, "files.deletePermanent", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      const file = await getOwnedFile(id, user.id);

      if (!file.deletedAt) {
        throw new ValidationError("File must be in trash before it can be permanently deleted");
      }

      await deleteObject(file.storageKey);
      await db.file.delete({ where: { id } });

      return ok({ success: true }, { message: "File permanently deleted" });
    } catch (error) {
      return fail(error);
    }
  });
}
