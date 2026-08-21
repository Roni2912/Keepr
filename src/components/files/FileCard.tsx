"use client";

import { motion } from "framer-motion";
import { Download, FolderInput, MoreVertical, RotateCcw, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileIcon } from "@/components/files/FileIcon";
import { MoveToFolderDialog } from "@/components/files/MoveToFolderDialog";
import { ShareDialog } from "@/components/files/ShareDialog";
import { apiMutate } from "@/lib/api-client";
import type { PublicFileWithPreview } from "@/lib/files/preview";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

export function FileCard({
  file,
  view,
  mode = "active",
  onUpdate,
  onRemove,
  onPurge,
  onPreview,
}: {
  file: PublicFileWithPreview;
  view: "grid" | "list";
  mode?: "active" | "shared" | "trash";
  onUpdate: (file: PublicFileWithPreview) => void;
  onRemove: (id: string, action: "trash" | "restore") => void;
  onPurge: (id: string) => void;
  onPreview: (file: PublicFileWithPreview) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(file.name);
  const [shareOpen, setShareOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submitRename() {
    setRenaming(false);
    if (!name.trim() || name === file.name) {
      setName(file.name);
      return;
    }
    const promise = apiMutate<{ file: PublicFileWithPreview }>(`/api/files/${file.id}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
    });
    toast.promise(promise, {
      loading: "Renaming...",
      success: (res) => res.message ?? "Renamed successfully",
      error: (err: Error) => err.message,
    });
    try {
      const { data } = await promise;
      onUpdate(data.file);
    } catch {
      setName(file.name);
    }
  }

  async function handleTrash() {
    setBusy(true);
    const promise = apiMutate(`/api/files/${file.id}`, { method: "DELETE" });
    toast.promise(promise, {
      loading: "Moving to trash...",
      success: (res) => res.message ?? "Moved to trash",
      error: (err: Error) => err.message,
    });
    try {
      await promise;
      onRemove(file.id, "trash");
    } catch {
      // toast.promise already surfaced the error
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
  }

  async function handleRestore() {
    const promise = apiMutate(`/api/files/${file.id}/restore`, { method: "POST" });
    toast.promise(promise, {
      loading: "Restoring...",
      success: (res) => res.message ?? "Restored",
      error: (err: Error) => err.message,
    });
    try {
      await promise;
      onRemove(file.id, "restore");
    } catch {
      // toast.promise already surfaced the error
    }
  }

  async function handlePermanentDelete() {
    setBusy(true);
    const promise = apiMutate(`/api/files/${file.id}/permanent`, { method: "DELETE" });
    toast.promise(promise, {
      loading: "Deleting forever...",
      success: (res) => res.message ?? "File permanently deleted",
      error: (err: Error) => err.message,
    });
    try {
      await promise;
      onPurge(file.id);
    } catch {
      // toast.promise already surfaced the error
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
  }

  const nameField =
    mode !== "trash" && renaming ? (
      <input
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={submitRename}
        onKeyDown={(event) => event.key === "Enter" && submitRename()}
        className="h-7 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    ) : mode !== "trash" ? (
      <button
        type="button"
        onClick={() => setRenaming(true)}
        className="block w-full truncate text-left text-sm font-medium text-foreground hover:underline"
      >
        {file.name}
      </button>
    ) : (
      <span className="block w-full truncate text-left text-sm font-medium text-foreground">
        {file.name}
      </span>
    );

  const isImage = file.mimeType.startsWith("image/");

  const thumbnail = (
    <button
      type="button"
      onClick={() => onPreview(file)}
      aria-label={`Preview ${file.name}`}
      className={cn(
        "flex shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-secondary",
        view === "grid" ? "h-64 w-full" : "h-10 w-10",
      )}
    >
      {isImage && file.previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={file.previewUrl}
          alt={file.name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <FileIcon mimeType={file.mimeType} className={view === "grid" ? "h-12 w-12" : "h-5 w-5"} />
      )}
    </button>
  );

  const actionsMenu =
    mode === "trash" ? (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="File actions"
              className="card-action-trigger text-muted-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_15%)] aria-expanded:bg-transparent focus-visible:ring-0"
            />
          }
        >
          <MoreVertical className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleRestore}>
            <RotateCcw className="h-4 w-4" />
            Restore
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete forever
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ) : (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="File actions"
              className="card-action-trigger text-muted-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_15%)] aria-expanded:bg-transparent focus-visible:ring-0"
            />
          }
        >
          <MoreVertical className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem render={<a href={`/api/files/${file.id}/download`} />}>
            <Download className="h-4 w-4" />
            Download
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4" />
            Share
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setMoveOpen(true)}>
            <FolderInput className="h-4 w-4" />
            Move to folder
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );

  const dialogs = (
    <>
      {mode !== "trash" && (
        <>
          <ShareDialog
            file={file}
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            onUpdate={onUpdate}
          />
          <MoveToFolderDialog
            file={file}
            open={moveOpen}
            onClose={() => setMoveOpen(false)}
            onUpdate={onUpdate}
          />
        </>
      )}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{mode === "trash" ? "Delete forever?" : "Delete file?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {mode === "trash"
                ? `"${file.name}" will be permanently deleted. This can't be undone.`
                : `"${file.name}" will be moved to trash.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={mode === "trash" ? handlePermanentDelete : handleTrash}
              className="bg-danger text-danger-foreground hover:bg-danger/90"
            >
              {busy ? "Deleting..." : mode === "trash" ? "Delete forever" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );

  if (view === "list") {
    return (
      <motion.div
        layout
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
      >
        <Card className="flex-row cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-secondary">
          {thumbnail}
          <div className="min-w-0 flex-1">{nameField}</div>
          <span className="shrink-0 text-xs text-muted-foreground">
            {formatBytes(file.sizeBytes)}
          </span>
          {file.visibility === "PUBLIC" && <Badge variant="secondary">Public</Badge>}
          {actionsMenu}
        </Card>
        {dialogs}
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.15 }}
    >
      <Card className="cursor-pointer gap-3 p-4 transition-colors hover:bg-secondary">
        {thumbnail}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {nameField}
            <p className="text-xs text-muted-foreground">{formatBytes(file.sizeBytes)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {file.visibility === "PUBLIC" && <Badge variant="secondary">Public</Badge>}
            {actionsMenu}
          </div>
        </div>
      </Card>
      {dialogs}
    </motion.div>
  );
}
