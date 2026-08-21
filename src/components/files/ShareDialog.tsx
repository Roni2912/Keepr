"use client";

import { Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiMutate } from "@/lib/api-client";
import type { PublicFileWithPreview } from "@/lib/files/preview";

export function ShareDialog({
  file,
  open,
  onClose,
  onUpdate,
}: {
  file: PublicFileWithPreview;
  open: boolean;
  onClose: () => void;
  onUpdate: (file: PublicFileWithPreview) => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  // Use the origin the dashboard is actually being viewed from (e.g. a LAN
  // IP when testing from a phone on the same network) rather than a fixed
  // build-time env value, so the generated link is reachable from wherever
  // the person opening this dialog actually is.
  const shareUrl = file.shareToken
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/s/${file.shareToken}`
    : null;

  async function setVisibility(visibility: "PUBLIC" | "PRIVATE") {
    setSubmitting(true);
    const promise = apiMutate<{ file: PublicFileWithPreview }>(`/api/files/${file.id}/visibility`, {
      method: "PATCH",
      body: JSON.stringify({ visibility }),
    });
    toast.promise(promise, {
      loading: visibility === "PUBLIC" ? "Creating public link..." : "Making private...",
      success: (res) => res.message ?? "Updated",
      error: (err: Error) => err.message,
    });
    try {
      const { data } = await promise;
      onUpdate(data.file);
    } catch {
      // toast.promise already surfaced the error
    } finally {
      setSubmitting(false);
    }
  }

  async function copyLink() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    toast.success("Link copied to clipboard");
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share &quot;{file.name}&quot;</DialogTitle>
          <DialogDescription>
            {file.visibility === "PUBLIC"
              ? "Anyone with the link can view and download this file."
              : "This file is private. Only you can access it."}
          </DialogDescription>
        </DialogHeader>

        {shareUrl && (
          <div className="flex items-center gap-2">
            <Input readOnly value={shareUrl} onFocus={(event) => event.target.select()} />
            <Button size="icon" onClick={copyLink} aria-label="Copy link">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {file.visibility === "PUBLIC" ? (
            <Button
              variant="secondary"
              disabled={submitting}
              onClick={() => setVisibility("PRIVATE")}
            >
              {submitting ? "Making private..." : "Make private"}
            </Button>
          ) : (
            <Button disabled={submitting} onClick={() => setVisibility("PUBLIC")}>
              {submitting ? "Creating..." : "Create public link"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
