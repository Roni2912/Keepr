"use client";

import { FilePreviewContent } from "@/components/files/FilePreviewContent";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { PublicFileWithPreview } from "@/lib/files/preview";

export function PreviewDialog({
  file,
  open,
  onClose,
}: {
  file: PublicFileWithPreview;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="w-[95vw] sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="truncate">{file.name}</DialogTitle>
        </DialogHeader>
        <FilePreviewContent mimeType={file.mimeType} previewUrl={file.previewUrl} name={file.name} />
      </DialogContent>
    </Dialog>
  );
}
