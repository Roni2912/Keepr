"use client";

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
import type { PublicFolder } from "@/lib/files/public-folder";

export function NewFolderDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (folder: PublicFolder) => void;
}) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!name.trim()) return;
    setSubmitting(true);
    const promise = apiMutate<{ folder: PublicFolder }>("/api/folders", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    toast.promise(promise, {
      loading: "Creating folder...",
      success: (res) => res.message ?? "Folder created",
      error: (err: Error) => err.message,
    });
    try {
      const { data } = await promise;
      onCreated(data.folder);
      setName("");
      onClose();
    } catch {
      // toast.promise already surfaced the error
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setName("");
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New folder</DialogTitle>
          <DialogDescription>Give your folder a name.</DialogDescription>
        </DialogHeader>
        <Input
          autoFocus
          placeholder="Untitled folder"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && submit()}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={submitting || !name.trim()} onClick={submit}>
            {submitting ? "Creating..." : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
