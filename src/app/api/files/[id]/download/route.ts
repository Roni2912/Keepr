import { NextResponse } from "next/server";
import { fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth/require-user";
import { NotFoundError } from "@/lib/errors";
import { getOwnedFile } from "@/lib/files/get-owned-file";
import { withRequestLogging } from "@/lib/logger";
import { createDownloadUrl } from "@/lib/s3/presign";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return withRequestLogging(request, "files.download", async () => {
    try {
      const user = await requireUser();
      const { id } = await context.params;
      const file = await getOwnedFile(id, user.id);

      if (file.status !== "UPLOADED" || file.deletedAt) {
        throw new NotFoundError("File not found");
      }

      const url = await createDownloadUrl({ key: file.storageKey, filename: file.originalName });
      return NextResponse.redirect(url);
    } catch (error) {
      return fail(error);
    }
  });
}
