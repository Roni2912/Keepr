import { fileTypeFromBuffer } from "file-type";
import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { ValidationError } from "@/lib/errors";
import { getOwnedFile } from "@/lib/files/get-owned-file";
import { toPublicFileWithPreview } from "@/lib/files/preview";
import { withRequestLogging } from "@/lib/logger";
import { deleteObject, headObject, readMagicBytes } from "@/lib/s3/object";
import { isDangerousFile } from "@/lib/validations/file.schema";

const DANGEROUS_DETECTED_EXTENSIONS = new Set(["exe", "dll", "elf", "sh", "bat", "msi", "apk", "jar"]);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return withRequestLogging(request, "files.confirm", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const { id } = await context.params;
      const file = await getOwnedFile(id, user.id);

      const head = await headObject(file.storageKey);
      if (!head) {
        await db.file.update({ where: { id: file.id }, data: { status: "FAILED" } });
        throw new ValidationError("Upload was not found in storage");
      }

      if (head.sizeBytes !== Number(file.sizeBytes)) {
        await deleteObject(file.storageKey);
        await db.file.update({ where: { id: file.id }, data: { status: "FAILED" } });
        throw new ValidationError("Uploaded file size does not match what was declared");
      }

      const sample = await readMagicBytes(file.storageKey);
      const detected = sample ? await fileTypeFromBuffer(sample) : undefined;
      const detectedIsDangerous =
        detected &&
        (DANGEROUS_DETECTED_EXTENSIONS.has(detected.ext) ||
          isDangerousFile(`file.${detected.ext}`, detected.mime));

      if (detectedIsDangerous) {
        await deleteObject(file.storageKey);
        await db.file.update({ where: { id: file.id }, data: { status: "FAILED" } });
        throw new ValidationError("This file type is not allowed");
      }

      const updated = await db.file.update({
        where: { id: file.id },
        data: { status: "UPLOADED", sizeBytes: BigInt(head.sizeBytes), checksum: head.etag },
      });

      return ok({ file: await toPublicFileWithPreview(updated) }, { message: "Upload complete" });
    } catch (error) {
      return fail(error);
    }
  });
}
