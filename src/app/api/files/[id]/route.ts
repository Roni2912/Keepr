import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { getOwnedFile } from "@/lib/files/get-owned-file";
import { toPublicFileWithPreview } from "@/lib/files/preview";
import { withRequestLogging } from "@/lib/logger";
import { deleteObject } from "@/lib/s3/object";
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
  return withRequestLogging(request, "files.rename", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      await getOwnedFile(id, user.id);

      const body = renameSchema.parse(await request.json());
      const updated = await db.file.update({
        where: { id },
        data: { originalName: body.name },
      });

      return ok({ file: await toPublicFileWithPreview(updated) }, { message: "Renamed successfully" });
    } catch (error) {
      return fail(error);
    }
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  return withRequestLogging(request, "files.delete", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      const file = await getOwnedFile(id, user.id);

      await deleteObject(file.storageKey);
      await db.file.delete({ where: { id } });

      return ok({ success: true }, { message: "File deleted" });
    } catch (error) {
      return fail(error);
    }
  });
}
