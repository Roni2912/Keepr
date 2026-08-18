import type { File as PrismaFile } from "@/generated/prisma";
import { toPublicFile, type PublicFile } from "@/lib/files/public-file";
import { createPreviewUrl } from "@/lib/s3/presign";

export type PublicFileWithPreview = PublicFile & { previewUrl: string | null };

export function isPreviewable(mimeType: string): boolean {
  return (
    mimeType.startsWith("image/") ||
    mimeType.startsWith("video/") ||
    mimeType.startsWith("audio/") ||
    mimeType === "application/pdf"
  );
}

export async function toPublicFileWithPreview(file: PrismaFile): Promise<PublicFileWithPreview> {
  const base = toPublicFile(file);
  if (file.status !== "UPLOADED" || !isPreviewable(file.mimeType)) {
    return { ...base, previewUrl: null };
  }
  const previewUrl = await createPreviewUrl({ key: file.storageKey });
  return { ...base, previewUrl };
}
