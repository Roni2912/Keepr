"use client";

import { AnimatePresence } from "framer-motion";
import { LayoutGrid, List, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FileCard } from "@/components/files/FileCard";
import { PreviewDialog } from "@/components/files/PreviewDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { FileDropzone } from "@/components/upload/FileDropzone";
import { UploadQueueList, useUploadQueue } from "@/components/upload/UploadQueue";
import { apiFetch } from "@/lib/api-client";
import { formatBytes } from "@/lib/format";
import type { PublicFileWithPreview } from "@/lib/files/preview";
import { cn } from "@/lib/utils";

type Sort = "date" | "name" | "size";

const SORT_LABELS: Record<Sort, string> = {
  date: "Newest first",
  name: "Name",
  size: "Largest first",
};

export type FileStats = {
  fileCount: number;
  storageUsedBytes: number;
  storageQuotaBytes: number;
};

type ListResponse = {
  files: PublicFileWithPreview[];
  nextCursor: string | null;
  stats: FileStats;
};

export function FileExplorer({
  initialFiles,
  initialNextCursor,
  initialStats,
}: {
  initialFiles: PublicFileWithPreview[];
  initialNextCursor: string | null;
  initialStats: FileStats;
}) {
  const [files, setFiles] = useState(initialFiles);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const [stats, setStats] = useState(initialStats);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("date");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [previewFile, setPreviewFile] = useState<PublicFileWithPreview | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const isFirstRun = useRef(true);

  function handlePreview(file: PublicFileWithPreview) {
    setPreviewFile(file);
    setPreviewOpen(true);
  }

  const { items: uploadItems, enqueue, cancel, dismiss } = useUploadQueue((uploaded) => {
    setFiles((current) => [uploaded, ...current]);
    setStats((current) => ({
      ...current,
      fileCount: current.fileCount + 1,
      storageUsedBytes: current.storageUsedBytes + uploaded.sizeBytes,
    }));
  });

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    const timeout = setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams({ sort });
      if (query) params.set("q", query);
      const { data } = await apiFetch<ListResponse>(`/api/files?${params}`);
      if (data) {
        setFiles(data.files);
        setNextCursor(data.nextCursor);
        setStats(data.stats);
      }
      setLoading(false);
    }, 300);
    return () => clearTimeout(timeout);
  }, [query, sort]);

  async function loadMore() {
    if (!nextCursor) return;
    setLoadingMore(true);
    const params = new URLSearchParams({ sort, cursor: nextCursor });
    if (query) params.set("q", query);
    const { data } = await apiFetch<ListResponse>(`/api/files?${params}`);
    if (data) {
      setFiles((current) => [...current, ...data.files]);
      setNextCursor(data.nextCursor);
    }
    setLoadingMore(false);
  }

  function handleUpdate(updated: PublicFileWithPreview) {
    setFiles((current) => current.map((file) => (file.id === updated.id ? updated : file)));
  }

  function handleDelete(id: string) {
    const removed = files.find((file) => file.id === id);
    setFiles((current) => current.filter((file) => file.id !== id));
    if (removed) {
      setStats((current) => ({
        ...current,
        fileCount: Math.max(0, current.fileCount - 1),
        storageUsedBytes: Math.max(0, current.storageUsedBytes - removed.sizeBytes),
      }));
    }
  }

  // Floor to a visible sliver so near-zero usage doesn't look like an empty/broken bar.
  const usagePercent =
    stats.storageUsedBytes > 0
      ? Math.max(2, Math.min(100, Math.round((stats.storageUsedBytes / stats.storageQuotaBytes) * 100)))
      : 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-8">
      <FileDropzone onFiles={enqueue} />
      <UploadQueueList items={uploadItems} onCancel={cancel} onDismiss={dismiss} />

      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-foreground">
          <span className="font-medium">{stats.fileCount}</span>{" "}
          {stats.fileCount === 1 ? "file" : "files"} &middot;{" "}
          {formatBytes(stats.storageUsedBytes)} of {formatBytes(stats.storageQuotaBytes)} used
        </p>
        <Progress value={usagePercent} className="w-full sm:w-40" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search files..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Select value={sort} onValueChange={(value) => setSort(value as Sort)}>
            <SelectTrigger className="h-10 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SORT_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1 rounded-full border border-input p-1">
            <Button
              type="button"
              variant={view === "grid" ? "secondary" : "ghost"}
              size="icon-sm"
              aria-label="Grid view"
              onClick={() => setView("grid")}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant={view === "list" ? "secondary" : "ghost"}
              size="icon-sm"
              aria-label="List view"
              onClick={() => setView("list")}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <div
          className={cn(
            "gap-3",
            view === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col",
          )}
        >
          {Array.from({ length: view === "grid" ? 6 : 4 }).map((_, index) => (
            <Skeleton
              key={index}
              className={view === "grid" ? "h-40 rounded-2xl" : "h-14 rounded-2xl"}
            />
          ))}
        </div>
      ) : files.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border py-16 text-center">
          <p className="text-sm font-medium text-foreground">
            {query ? "No files match your search" : "No files yet"}
          </p>
          {!query && (
            <p className="text-sm text-muted-foreground">
              Drag a file into the box above to upload your first one.
            </p>
          )}
        </div>
      ) : (
        <>
          <div
            className={cn(
              "gap-3",
              view === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col",
            )}
          >
            <AnimatePresence initial={false}>
              {files.map((file) => (
                <FileCard
                  key={file.id}
                  file={file}
                  view={view}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                  onPreview={handlePreview}
                />
              ))}
            </AnimatePresence>
          </div>
          {nextCursor && (
            <Button
              variant="secondary"
              onClick={loadMore}
              disabled={loadingMore}
              className="mx-auto"
            >
              {loadingMore ? "Loading..." : "Load more"}
            </Button>
          )}
        </>
      )}

      {previewFile && (
        <PreviewDialog
          file={previewFile}
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}
