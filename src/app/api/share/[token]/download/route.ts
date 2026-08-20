import { NextResponse } from "next/server";
import { fail } from "@/lib/api-response";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { withRequestLogging } from "@/lib/logger";
import { createShareUrl } from "@/lib/s3/presign";

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  return withRequestLogging(request, "share.download", async () => {
    try {
      const { token } = await context.params;
      const file = await db.file.findUnique({ where: { shareToken: token } });

      if (!file || file.visibility !== "PUBLIC" || file.status !== "UPLOADED" || file.deletedAt) {
        throw new NotFoundError("This link is invalid or has expired");
      }

      const url = await createShareUrl({ key: file.storageKey, filename: file.originalName });
      return NextResponse.redirect(url);
    } catch (error) {
      return fail(error);
    }
  });
}
