import { randomBytes } from "node:crypto";
import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { getOwnedFile } from "@/lib/files/get-owned-file";
import { toPublicFileWithPreview } from "@/lib/files/preview";
import { withRequestLogging } from "@/lib/logger";
import { visibilitySchema } from "@/lib/validations/file.schema";

function generateShareToken() {
  return randomBytes(16).toString("base64url");
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return withRequestLogging(request, "files.visibility", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      await getOwnedFile(id, user.id);

      const body = visibilitySchema.parse(await request.json());
      const updated = await db.file.update({
        where: { id },
        data: {
          visibility: body.visibility,
          shareToken: body.visibility === "PUBLIC" ? generateShareToken() : null,
        },
      });

      const message =
        body.visibility === "PUBLIC" ? "File is now public" : "File is now private";
      return ok({ file: await toPublicFileWithPreview(updated) }, { message });
    } catch (error) {
      return fail(error);
    }
  });
}
