import { sanitizeFilename } from "@/lib/validations/file.schema";

export function buildStorageKey(userId: string, fileId: string, filename: string): string {
  return `users/${userId}/${fileId}/${sanitizeFilename(filename)}`;
}
