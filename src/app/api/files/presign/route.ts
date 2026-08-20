import { randomUUID } from "node:crypto";
import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { ForbiddenError, RateLimitError } from "@/lib/errors";
import { getOwnedFolder } from "@/lib/files/get-owned-folder";
import { hasQuotaFor } from "@/lib/files/quota";
import { requestMeta } from "@/lib/http";
import { withRequestLogging } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { buildStorageKey } from "@/lib/s3/keys";
import { createUploadUrl } from "@/lib/s3/presign";
import { presignSchema, sanitizeFilename } from "@/lib/validations/file.schema";

const PRESIGN_LIMIT = 30;
const PRESIGN_WINDOW_MS = 5 * 60 * 1000;

export async function POST(request: Request) {
  return withRequestLogging(request, "files.presign", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { ip } = requestMeta(request);
      const { allowed, retryAfterSeconds } = rateLimit(
        `presign:${user.id}:${ip ?? "unknown"}`,
        PRESIGN_LIMIT,
        PRESIGN_WINDOW_MS,
      );
      if (!allowed) {
        throw new RateLimitError(`Too many upload requests. Try again in ${retryAfterSeconds}s.`);
      }

      const body = presignSchema.parse(await request.json());

      if (body.folderId) {
        await getOwnedFolder(body.folderId, user.id);
      }

      const withinQuota = await hasQuotaFor(user.id, body.size);
      if (!withinQuota) {
        throw new ForbiddenError("Storage quota exceeded");
      }

      const fileId = randomUUID();
      const originalName = sanitizeFilename(body.filename);
      const storageKey = buildStorageKey(user.id, fileId, body.filename);

      await db.file.create({
        data: {
          id: fileId,
          ownerId: user.id,
          folderId: body.folderId ?? null,
          originalName,
          storageKey,
          mimeType: body.mimeType,
          sizeBytes: BigInt(body.size),
          status: "PENDING",
        },
      });

      const uploadUrl = await createUploadUrl({
        key: storageKey,
        contentType: body.mimeType,
        contentLength: body.size,
      });

      return ok({ fileId, uploadUrl });
    } catch (error) {
      return fail(error);
    }
  });
}
