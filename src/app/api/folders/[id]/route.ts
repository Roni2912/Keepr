import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { getOwnedFolder } from "@/lib/files/get-owned-folder";
import { toPublicFolder } from "@/lib/files/public-folder";
import { withRequestLogging } from "@/lib/logger";
import { renameFolderSchema } from "@/lib/validations/file.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  return withRequestLogging(request, "folders.rename", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      await getOwnedFolder(id, user.id);

      const body = renameFolderSchema.parse(await request.json());
      const updated = await db.folder.update({ where: { id }, data: { name: body.name } });

      return ok({ folder: toPublicFolder(updated) }, { message: "Renamed successfully" });
    } catch (error) {
      return fail(error);
    }
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  return withRequestLogging(request, "folders.trash", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      await getOwnedFolder(id, user.id);

      const now = new Date();
      await db.$transaction([
        db.folder.update({ where: { id }, data: { deletedAt: now } }),
        db.file.updateMany({ where: { folderId: id }, data: { deletedAt: now } }),
      ]);

      return ok({ success: true }, { message: "Moved to trash" });
    } catch (error) {
      return fail(error);
    }
  });
}
