import { z } from "zod";

export const MAX_FILE_SIZE_BYTES = 250 * 1024 * 1024;
export const FREE_TIER_QUOTA_BYTES = 5 * 1024 * 1024 * 1024;

const DANGEROUS_EXTENSIONS = new Set([
  "exe", "bat", "cmd", "com", "scr", "msi", "app", "dmg", "pkg",
  "sh", "bash", "zsh", "ps1", "vbs", "vbe", "js", "jse", "wsf", "wsh",
  "php", "phtml", "jar", "apk", "dll", "so", "bin", "run", "action",
]);

const DANGEROUS_MIME_TYPES = new Set([
  "application/x-msdownload",
  "application/x-msdos-program",
  "application/x-sh",
  "application/x-bat",
  "application/vnd.microsoft.portable-executable",
  "application/x-executable",
]);

export function getExtension(filename: string): string {
  const match = /\.([a-zA-Z0-9]+)$/.exec(filename);
  return match ? match[1].toLowerCase() : "";
}

export function isDangerousFile(filename: string, mimeType: string): boolean {
  return DANGEROUS_EXTENSIONS.has(getExtension(filename)) || DANGEROUS_MIME_TYPES.has(mimeType);
}

/**
 * Strips path separators and control characters, normalizes unicode, and
 * caps length, so a value from the client can never influence the eventual
 * S3 key path or contain unprintable bytes.
 */
export function sanitizeFilename(filename: string): string {
  const normalized = filename.normalize("NFKC");
  const withoutPathParts = normalized.split(/[/\\]/).pop() ?? normalized;
  const stripped = withoutPathParts
    .replace(/[\x00-\x1f\x7f]/g, "")
    .replace(/^\.+/, "")
    .trim();
  const safe = stripped.length > 0 ? stripped : "file";
  return safe.slice(0, 255);
}

export const presignSchema = z
  .object({
    filename: z.string().min(1).max(255),
    mimeType: z.string().min(1).max(255),
    size: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
    folderId: z.string().nullable().optional(),
  })
  .refine((value) => !isDangerousFile(value.filename, value.mimeType), {
    message: "This file type is not allowed",
    path: ["filename"],
  });

export const renameSchema = z.object({
  name: z.string().min(1).max(255).transform(sanitizeFilename).optional(),
  folderId: z.string().nullable().optional(),
});

export const visibilitySchema = z.object({
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
});

export const listFilesSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  q: z.string().max(255).optional(),
  sort: z.enum(["name", "date", "size"]).default("date"),
  scope: z.enum(["active", "shared", "trash"]).default("active"),
  folderId: z.string().optional(),
});

export const createFolderSchema = z.object({
  name: z.string().min(1).max(255).transform(sanitizeFilename),
});

export const renameFolderSchema = z.object({
  name: z.string().min(1).max(255).transform(sanitizeFilename),
});
