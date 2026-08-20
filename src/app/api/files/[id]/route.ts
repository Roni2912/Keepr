import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { getOwnedFile } from "@/lib/files/get-owned-file";
import { getOwnedFolder } from "@/lib/files/get-owned-folder";
import { toPublicFileWithPreview } from "@/lib/files/preview";
import { withRequestLogging } from "@/lib/logger";
import { renameSchema } from "@/lib/validations/file.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  return withRequestLogging(request, "files.get", async () => {
    try {
      const user = await requireUser();
      const { id } = await context.params;
      const file = await getOwnedFile(id, user.id);
      return ok({ file: await toPublicFileWithPreview(file) });
    } catch (error) {
      return fail(error);
    }
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  return withRequestLogging(request, "files.update", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      await getOwnedFile(id, user.id);

      const body = renameSchema.parse(await request.json());
      if (body.folderId) await getOwnedFolder(body.folderId, user.id);

      const updated = await db.file.update({
        where: { id },
        data: {
          ...(body.name ? { originalName: body.name } : {}),
          ...(body.folderId !== undefined ? { folderId: body.folderId } : {}),
        },
      });

      const message = body.folderId !== undefined ? "Moved" : "Renamed successfully";
      return ok({ file: await toPublicFileWithPreview(updated) }, { message });
    } catch (error) {
      return fail(error);
    }
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  return withRequestLogging(request, "files.trash", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      await getOwnedFile(id, user.id);

      await db.file.update({ where: { id }, data: { deletedAt: new Date() } });

      return ok({ success: true }, { message: "Moved to trash" });
    } catch (error) {
      return fail(error);
    }
  });
}
