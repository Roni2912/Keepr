"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FilePreviewContent } from "@/components/files/FilePreviewContent";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { PublicFileWithPreview } from "@/lib/files/preview";
import { cn } from "@/lib/utils";

export function PreviewDialog({
  file,
  open,
  onClose,
}: {
  file: PublicFileWithPreview;
  open: boolean;
  onClose: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    function handleChange() {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    }
    document.addEventListener("fullscreenchange", handleChange);
    return () => document.removeEventListener("fullscreenchange", handleChange);
  }, []);

  async function exitFullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
  }

  async function enterFullscreen() {
    await containerRef.current?.requestFullscreen();
  }

  async function handleOpenChange(next: boolean) {
    if (next) return;
    await exitFullscreen();
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="w-[95vw] min-w-0 overflow-hidden sm:max-w-4xl"
        headerActions={
          file.previewUrl && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={enterFullscreen}
              aria-label="Full screen"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          )
        }
      >
        <DialogHeader className="pr-18">
          <DialogTitle className="truncate">{file.name}</DialogTitle>
        </DialogHeader>
        <div
          ref={containerRef}
          className={cn(
            "relative flex min-w-0 items-center justify-center overflow-hidden bg-background",
            isFullscreen && "h-screen w-screen",
          )}
        >
          {/* Lives inside the fullscreened element - everything outside it is invisible once fullscreen is active. */}
          {isFullscreen && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={exitFullscreen}
              aria-label="Exit full screen"
              className="absolute top-4 right-4 z-10 bg-background/80"
            >
              <Minimize2 className="h-4 w-4" />
            </Button>
          )}
          <FilePreviewContent
            mimeType={file.mimeType}
            previewUrl={file.previewUrl}
            name={file.name}
            fullscreen={isFullscreen}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
