"use client";

import { useEffect, useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch } from "@/lib/api-client";
import type { PublicFileWithPreview } from "@/lib/files/preview";
import type { PublicFolder } from "@/lib/files/public-folder";

const ROOT_VALUE = "__root__";

export function MoveToFolderDialog({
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
  const [folders, setFolders] = useState<PublicFolder[]>([]);
  const [value, setValue] = useState(file.folderId ?? ROOT_VALUE);
  const [submitting, setSubmitting] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  // Reset the selection whenever the dialog transitions from closed to open.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setValue(file.folderId ?? ROOT_VALUE);
  }

  useEffect(() => {
    if (!open) return;
    apiFetch<{ folders: PublicFolder[] }>("/api/folders").then(({ data }) => {
      if (data) setFolders(data.folders);
    });
  }, [open]);

  const selectItems: Record<string, string> = {
    [ROOT_VALUE]: "My Files (no folder)",
    ...Object.fromEntries(folders.map((folder) => [folder.id, folder.name])),
  };

  async function submit() {
    setSubmitting(true);
    const folderId = value === ROOT_VALUE ? null : value;
    const { data, error, message } = await apiFetch<{ file: PublicFileWithPreview }>(
      `/api/files/${file.id}`,
      { method: "PATCH", body: JSON.stringify({ folderId }) },
    );
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data) onUpdate(data.file);
    if (message) toast.success(message);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move &quot;{file.name}&quot;</DialogTitle>
          <DialogDescription>Choose a folder to move this file into.</DialogDescription>
        </DialogHeader>
        <Select
          value={value}
          onValueChange={(next) => setValue(next ?? ROOT_VALUE)}
          items={selectItems}
        >
          <SelectTrigger className="h-10 w-full rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ROOT_VALUE}>My Files (no folder)</SelectItem>
            {folders.map((folder) => (
              <SelectItem key={folder.id} value={folder.id}>
                {folder.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={submitting} onClick={submit}>
            Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
