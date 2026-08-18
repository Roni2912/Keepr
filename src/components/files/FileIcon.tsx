import { FileArchive, FileAudio, FileImage, FileText, FileVideo, File as FileGeneric } from "lucide-react";
import { cn } from "@/lib/utils";

function categoryFor(mimeType: string): "image" | "video" | "audio" | "pdf" | "archive" | "generic" {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType === "application/pdf") return "pdf";
  if (/zip|tar|rar|7z|gzip/.test(mimeType)) return "archive";
  return "generic";
}

const iconByCategory = {
  image: FileImage,
  video: FileVideo,
  audio: FileAudio,
  pdf: FileText,
  archive: FileArchive,
  generic: FileGeneric,
} as const;

const colorByCategory: Record<ReturnType<typeof categoryFor>, string> = {
  image: "text-accent",
  video: "text-primary",
  audio: "text-primary",
  pdf: "text-danger",
  archive: "text-warning",
  generic: "text-muted-foreground",
};

export function FileIcon({ mimeType, className }: { mimeType: string; className?: string }) {
  const category = categoryFor(mimeType);
  const Icon = iconByCategory[category];
  return <Icon aria-hidden="true" className={cn("h-6 w-6", colorByCategory[category], className)} />;
}
