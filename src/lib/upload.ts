"use client";

import { apiFetch } from "@/lib/api-client";
import type { PublicFileWithPreview } from "@/lib/files/preview";

export class UploadError extends Error {}

export type UploadStage = "presigning" | "uploading" | "verifying";

// Each stage is a real round trip (presign, then S3 PUT, then confirm) - nothing simulated.
export async function uploadFile(
  file: File,
  onStage: (stage: UploadStage, percent?: number) => void,
  signal?: AbortSignal,
  folderId?: string,
): Promise<PublicFileWithPreview> {
  onStage("presigning");
  const presign = await apiFetch<{ fileId: string; uploadUrl: string }>("/api/files/presign", {
    method: "POST",
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      folderId: folderId ?? undefined,
    }),
  });
  if (presign.error) throw new UploadError(presign.error.message);
  const { fileId, uploadUrl } = presign.data;

  onStage("uploading", 0);
  await putToS3(uploadUrl, file, (percent) => onStage("uploading", percent), signal);

  onStage("verifying");
  const confirm = await apiFetch<{ file: PublicFileWithPreview }>(`/api/files/${fileId}/confirm`, {
    method: "PATCH",
  });
  if (confirm.error) throw new UploadError(confirm.error.message);
  return confirm.data.file;
}

function putToS3(
  url: string,
  file: File,
  onProgress: (percent: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new UploadError("Upload to storage failed"));
    };
    xhr.onerror = () => reject(new UploadError("Upload to storage failed"));
    xhr.onabort = () => reject(new UploadError("Upload cancelled"));

    signal?.addEventListener("abort", () => xhr.abort());

    xhr.send(file);
  });
}
