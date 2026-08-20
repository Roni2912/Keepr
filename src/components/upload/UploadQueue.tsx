"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, X } from "lucide-react";
import { useCallback, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/format";
import type { PublicFileWithPreview } from "@/lib/files/preview";
import { UploadError, uploadFile, type UploadStage } from "@/lib/upload";
import { cn } from "@/lib/utils";

type QueueItem = {
  id: string;
  file: File;
  stage: UploadStage | "done" | "error";
  percent: number;
  error?: string;
  controller: AbortController;
};

const STAGE_LABEL: Record<UploadStage | "done" | "error", string> = {
  presigning: "Preparing...",
  uploading: "Uploading",
  verifying: "Verifying...",
  done: "Done",
  error: "Failed",
};

// Upload lifecycle order - keeps stage/percent updates monotonic (never regress).
const STAGE_ORDER: Record<UploadStage | "done" | "error", number> = {
  presigning: 0,
  uploading: 1,
  verifying: 2,
  done: 3,
  error: 3,
};

export function useUploadQueue(
  onComplete: (file: PublicFileWithPreview) => void,
  folderId?: string,
) {
  const [items, setItems] = useState<QueueItem[]>([]);

  const update = useCallback((id: string, patch: Partial<QueueItem>) => {
    setItems((current) =>
      current.map((item) => {
        if (item.id !== id) return item;

        const nextStage = patch.stage ?? item.stage;
        if (STAGE_ORDER[nextStage] < STAGE_ORDER[item.stage]) return item;

        const nextPercent = patch.percent ?? item.percent;
        const percent =
          nextStage === item.stage ? Math.max(item.percent, nextPercent) : nextPercent;

        return { ...item, ...patch, stage: nextStage, percent };
      }),
    );
  }, []);

  const enqueue = useCallback(
    (files: File[]) => {
      for (const file of files) {
        const id = crypto.randomUUID();
        const controller = new AbortController();
        setItems((current) => [
          ...current,
          { id, file, stage: "presigning", percent: 0, controller },
        ]);

        uploadFile(
          file,
          (stage, percent) => update(id, { stage, percent: percent ?? 0 }),
          controller.signal,
          folderId,
        )
          .then((uploaded) => {
            update(id, { stage: "done", percent: 100 });
            onComplete(uploaded);
            setTimeout(() => {
              setItems((current) => current.filter((item) => item.id !== id));
            }, 1500);
          })
          .catch((error: unknown) => {
            update(id, {
              stage: "error",
              error: error instanceof UploadError ? error.message : "Upload failed",
            });
          });
      }
    },
    [onComplete, update, folderId],
  );

  const cancel = useCallback((id: string) => {
    setItems((current) => {
      const item = current.find((entry) => entry.id === id);
      item?.controller.abort();
      return current.filter((entry) => entry.id !== id);
    });
  }, []);

  const dismiss = useCallback((id: string) => {
    setItems((current) => current.filter((entry) => entry.id !== id));
  }, []);

  return { items, enqueue, cancel, dismiss };
}

export function UploadQueueList({
  items,
  onCancel,
  onDismiss,
}: {
  items: QueueItem[];
  onCancel: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <motion.div
            key={item.id}
            layout
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{item.file.name}</p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {item.stage === "presigning" || item.stage === "verifying" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : item.stage === "done" ? (
                    <CheckCircle2 className="h-3 w-3 text-success" />
                  ) : null}
                  {item.stage === "uploading"
                    ? `${STAGE_LABEL.uploading} - ${item.percent}% of ${formatBytes(item.file.size)}`
                    : item.stage === "error"
                      ? item.error
                      : STAGE_LABEL[item.stage]}
                </p>
              </div>
              {(item.stage === "presigning" ||
                item.stage === "uploading" ||
                item.stage === "verifying") && (
                <button
                  type="button"
                  onClick={() => onCancel(item.id)}
                  aria-label="Cancel upload"
                  className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-danger"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              {item.stage === "error" && (
                <button
                  type="button"
                  onClick={() => onDismiss(item.id)}
                  className="shrink-0 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Dismiss
                </button>
              )}
            </div>
            <Progress
              value={item.stage === "uploading" ? item.percent : item.stage === "presigning" ? 8 : 100}
              className={cn(
                "[&_[data-slot=progress-track]]:h-1.5",
                item.stage === "error" && "[&_[data-slot=progress-indicator]]:bg-danger",
              )}
            >
              <span className="sr-only">{STAGE_LABEL[item.stage]}</span>
            </Progress>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
