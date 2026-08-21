"use client";

import { motion } from "framer-motion";
import { MoreVertical, Pencil, RotateCcw, Trash2 } from "lucide-react";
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
import { apiMutate } from "@/lib/api-client";
import type { PublicFolder } from "@/lib/files/public-folder";

function FolderGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M20,6h-8l-2-2H4C2.9,4,2.01,4.9,2.01,6L2,18c0,1.1,0.9,2,2,2h16c1.1,0,2-0.9,2-2V8C22,6.9,21.1,6,20,6z M15,9 c1.1,0,2,0.9,2,2c0,1.1-0.9,2-2,2s-2-0.9-2-2C13,9.9,13.9,9,15,9z M19,17h-8v-0.57c0-0.81,0.48-1.53,1.22-1.85 C13.07,14.21,14.01,14,15,14c0.99,0.21,1.93,0.21,2.78,0.58C18.52,14.9,19,15.62,19,16.43V17z"
      />
    </svg>
  );
}

export function FolderCard({
  folder,
  mode,
  onUpdate,
  onRemove,
}: {
  folder: PublicFolder;
  mode: "active" | "trash";
  onUpdate: (folder: PublicFolder) => void;
  onRemove: (id: string, action: "trash" | "restore" | "purge") => void;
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
    const promise = apiMutate<{ folder: PublicFolder }>(`/api/folders/${folder.id}`, {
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
      onUpdate(data.folder);
    } catch {
      setName(folder.name);
    }
  }

  async function handleTrash() {
    setBusy(true);
    const promise = apiMutate(`/api/folders/${folder.id}`, { method: "DELETE" });
    toast.promise(promise, {
      loading: "Moving to trash...",
      success: (res) => res.message ?? "Moved to trash",
      error: (err: Error) => err.message,
    });
    try {
      await promise;
      onRemove(folder.id, "trash");
    } catch {
      // toast.promise already surfaced the error
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
  }

  async function handleRestore() {
    const promise = apiMutate(`/api/folders/${folder.id}/restore`, { method: "POST" });
    toast.promise(promise, {
      loading: "Restoring...",
      success: (res) => res.message ?? "Restored",
      error: (err: Error) => err.message,
    });
    try {
      await promise;
      onRemove(folder.id, "restore");
    } catch {
      // toast.promise already surfaced the error
    }
  }

  async function handlePermanentDelete() {
    setBusy(true);
    const promise = apiMutate(`/api/folders/${folder.id}/permanent`, { method: "DELETE" });
    toast.promise(promise, {
      loading: "Deleting forever...",
      success: (res) => res.message ?? "Folder permanently deleted",
      error: (err: Error) => err.message,
    });
    try {
      await promise;
      onRemove(folder.id, "purge");
    } catch {
      // toast.promise already surfaced the error
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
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
            className="card-action-trigger text-muted-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_15%)] aria-expanded:bg-transparent focus-visible:ring-0"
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
      <Card className="flex-row cursor-pointer items-center gap-3 bg-secondary px-4 py-3 transition-colors hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_8%)]">
        <FolderGlyph className="h-7 w-7 shrink-0 text-foreground" />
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
              {busy ? "Deleting..." : mode === "active" ? "Delete" : "Delete forever"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
