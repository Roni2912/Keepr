import { fail, ok } from "@/lib/api-response";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { toPublicFile } from "@/lib/files/public-file";
import { withRequestLogging } from "@/lib/logger";
import { createShareUrl } from "@/lib/s3/presign";

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  return withRequestLogging(request, "share.get", async () => {
    try {
      const { token } = await context.params;
      const file = await db.file.findUnique({ where: { shareToken: token } });

      if (!file || file.visibility !== "PUBLIC" || file.status !== "UPLOADED" || file.deletedAt) {
        throw new NotFoundError("This link is invalid or has expired");
      }

      const downloadUrl = await createShareUrl({
        key: file.storageKey,
        filename: file.originalName,
      });

      return ok({ file: toPublicFile(file), downloadUrl });
    } catch (error) {
      return fail(error);
    }
  });
}
