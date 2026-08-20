"use client";

import { motion } from "framer-motion";
import { Folder, MoreVertical, Pencil, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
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
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiFetch } from "@/lib/api-client";
import type { PublicFolder } from "@/lib/files/public-folder";

export function FolderCard({
  folder,
  mode,
  onUpdate,
  onRemove,
}: {
  folder: PublicFolder;
  mode: "active" | "trash";
  onUpdate: (folder: PublicFolder) => void;
  onRemove: (id: string, opts?: { purge?: boolean }) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(folder.name);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submitRename() {
    setRenaming(false);
    if (!name.trim() || name === folder.name) {
      setName(folder.name);
      return;
    }
    const { data, error } = await apiFetch<{ folder: PublicFolder }>(
      `/api/folders/${folder.id}`,
      { method: "PATCH", body: JSON.stringify({ name }) },
    );
    if (error) {
      toast.error(error.message);
      setName(folder.name);
      return;
    }
    if (data) onUpdate(data.folder);
  }

  async function handleTrash() {
    setBusy(true);
    const { error, message } = await apiFetch(`/api/folders/${folder.id}`, { method: "DELETE" });
    setBusy(false);
    setConfirmOpen(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (message) toast.success(message);
    onRemove(folder.id);
  }

  async function handleRestore() {
    setBusy(true);
    const { error, message } = await apiFetch(`/api/folders/${folder.id}/restore`, {
      method: "POST",
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (message) toast.success(message);
    onRemove(folder.id);
  }

  async function handlePermanentDelete() {
    setBusy(true);
    const { error, message } = await apiFetch(`/api/folders/${folder.id}/permanent`, {
      method: "DELETE",
    });
    setBusy(false);
    setConfirmOpen(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (message) toast.success(message);
    onRemove(folder.id, { purge: true });
  }

  const nameField =
    mode === "active" && renaming ? (
      <input
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={submitRename}
        onKeyDown={(event) => event.key === "Enter" && submitRename()}
        className="h-7 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    ) : mode === "active" ? (
      <Link
        href={`/dashboard/folder/${folder.id}`}
        className="block truncate text-sm font-medium text-foreground hover:underline"
      >
        {folder.name}
      </Link>
    ) : (
      <span className="block truncate text-sm font-medium text-foreground">{folder.name}</span>
    );

  const actionsMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Folder actions"
            className="text-muted-foreground"
          />
        }
      >
        <MoreVertical className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {mode === "active" ? (
          <>
            <DropdownMenuItem onClick={() => setRenaming(true)}>
              <Pencil className="h-4 w-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem onClick={handleRestore}>
              <RotateCcw className="h-4 w-4" />
              Restore
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete forever
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.15 }}
    >
      <Card className="flex-row items-center gap-3 px-4 py-3">
        <Folder className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">{nameField}</div>
        {actionsMenu}
      </Card>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {mode === "active" ? "Delete folder?" : "Delete forever?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {mode === "active"
                ? `"${folder.name}" and its files will be moved to trash.`
                : `"${folder.name}" and its files will be permanently deleted. This can't be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={mode === "active" ? handleTrash : handlePermanentDelete}
              className="bg-danger text-danger-foreground hover:bg-danger/90"
            >
              {mode === "active" ? "Delete" : "Delete forever"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
