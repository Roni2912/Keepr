"use client";

import { motion } from "framer-motion";
import { Download, MoreVertical, Share2, Trash2 } from "lucide-react";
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
import { PreviewDialog } from "@/components/files/PreviewDialog";
import { ShareDialog } from "@/components/files/ShareDialog";
import { apiFetch } from "@/lib/api-client";
import type { PublicFileWithPreview } from "@/lib/files/preview";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

export function FileCard({
  file,
  view,
  onUpdate,
  onDelete,
}: {
  file: PublicFileWithPreview;
  view: "grid" | "list";
  onUpdate: (file: PublicFileWithPreview) => void;
  onDelete: (id: string) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(file.name);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function submitRename() {
    setRenaming(false);
    if (!name.trim() || name === file.name) {
      setName(file.name);
      return;
    }
    const { data, error } = await apiFetch<{ file: PublicFileWithPreview }>(
      `/api/files/${file.id}`,
      { method: "PATCH", body: JSON.stringify({ name }) },
    );
    if (error) {
      toast.error(error.message);
      setName(file.name);
      return;
    }
    if (data) onUpdate(data.file);
  }

  async function handleDelete() {
    setDeleting(true);
    const { error, message } = await apiFetch(`/api/files/${file.id}`, { method: "DELETE" });
    setDeleting(false);
    setConfirmOpen(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (message) toast.success(message);
    onDelete(file.id);
  }

  const nameField = renaming ? (
    <input
      autoFocus
      value={name}
      onChange={(event) => setName(event.target.value)}
      onBlur={submitRename}
      onKeyDown={(event) => event.key === "Enter" && submitRename()}
      className="h-7 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
    />
  ) : (
    <button
      type="button"
      onClick={() => setRenaming(true)}
      className="block w-full truncate text-left text-sm font-medium text-foreground hover:underline"
    >
      {file.name}
    </button>
  );

  const isImage = file.mimeType.startsWith("image/");

  const thumbnail = (
    <button
      type="button"
      onClick={() => setPreviewOpen(true)}
      aria-label={`Preview ${file.name}`}
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary",
        view === "grid" ? "h-28 w-full" : "h-10 w-10",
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
        <FileIcon mimeType={file.mimeType} className={view === "grid" ? "h-9 w-9" : "h-5 w-5"} />
      )}
    </button>
  );

  const actionsMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="File actions"
            className="text-muted-foreground"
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
        <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
          <Trash2 className="h-4 w-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const dialogs = (
    <>
      <PreviewDialog file={file} open={previewOpen} onClose={() => setPreviewOpen(false)} />
      <ShareDialog
        file={file}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        onUpdate={onUpdate}
      />
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete file?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{file.name}&quot; will be permanently deleted. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={handleDelete}
              className="bg-danger text-danger-foreground hover:bg-danger/90"
            >
              Delete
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
        <Card className="flex-row items-center gap-3 px-4 py-3">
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
      <Card className="gap-3 p-4">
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
