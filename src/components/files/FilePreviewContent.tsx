import { FileIcon } from "@/components/files/FileIcon";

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
}: {
  mimeType: string;
  previewUrl: string | null;
  name: string;
}) {
  if (!previewUrl) return <Unavailable mimeType={mimeType} />;

  if (mimeType.startsWith("image/")) {
    // Presigned, expiring, dynamic URLs aren't a fit for next/image's
    // optimization pipeline - a plain <img> is the correct tool here.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={previewUrl}
        alt={name}
        className="max-h-[85vh] w-full rounded-2xl object-contain"
      />
    );
  }

  if (mimeType.startsWith("video/")) {
    return <video src={previewUrl} controls className="max-h-[85vh] w-full rounded-2xl" />;
  }

  if (mimeType.startsWith("audio/")) {
    return <audio src={previewUrl} controls className="w-full" />;
  }

  if (mimeType === "application/pdf") {
    return (
      <iframe
        src={previewUrl}
        title={name}
        className="h-[85vh] w-full rounded-2xl border border-border"
      />
    );
  }

  return <Unavailable mimeType={mimeType} />;
}
