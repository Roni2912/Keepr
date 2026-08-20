import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { getOwnedFile } from "@/lib/files/get-owned-file";
import { toPublicFileWithPreview } from "@/lib/files/preview";
import { withRequestLogging } from "@/lib/logger";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withRequestLogging(request, "files.restore", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      await getOwnedFile(id, user.id);

      const updated = await db.file.update({ where: { id }, data: { deletedAt: null } });

      return ok({ file: await toPublicFileWithPreview(updated) }, { message: "Restored" });
    } catch (error) {
      return fail(error);
    }
  });
}
