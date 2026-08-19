import { FileIcon } from "@/components/files/FileIcon";
import { cn } from "@/lib/utils";

function Unavailable({ mimeType }: { mimeType: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <FileIcon mimeType={mimeType} className="h-12 w-12" />
      <p className="text-sm text-muted-foreground">No preview available for this file type</p>
    </div>
  );
}

export function FilePreviewContent({
  mimeType,
  previewUrl,
  name,
  fullscreen = false,
}: {
  mimeType: string;
  previewUrl: string | null;
  name: string;
  fullscreen?: boolean;
}) {
  if (!previewUrl) return <Unavailable mimeType={mimeType} />;

  const maxHeight = fullscreen ? "max-h-screen" : "max-h-[85vh]";
  const height = fullscreen ? "h-screen" : "h-[85vh]";
  const radius = fullscreen ? "" : "rounded-2xl";

  if (mimeType.startsWith("image/")) {
    // Presigned, expiring, dynamic URLs aren't a fit for next/image's
    // optimization pipeline - a plain <img> is the correct tool here.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={previewUrl}
        alt={name}
        className={cn(maxHeight, "w-full min-w-0 max-w-full object-contain", radius)}
      />
    );
  }

  if (mimeType.startsWith("video/")) {
    return (
      <video
        src={previewUrl}
        controls
        className={cn(maxHeight, "w-full min-w-0 max-w-full", radius)}
      />
    );
  }

  if (mimeType.startsWith("audio/")) {
    return <audio src={previewUrl} controls className="w-full" />;
  }

  if (mimeType === "application/pdf") {
    return (
      <iframe
        src={previewUrl}
        title={name}
        className={cn(height, "w-full min-w-0 max-w-full border border-border", radius)}
      />
    );
  }

  return <Unavailable mimeType={mimeType} />;
}
