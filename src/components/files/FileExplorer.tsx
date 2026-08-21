"use client";

import { AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronRight, FolderPlus, LayoutGrid, List, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FileCard } from "@/components/files/FileCard";
import { FolderCard } from "@/components/files/FolderCard";
import { NewFolderDialog } from "@/components/files/NewFolderDialog";
import { PreviewDialog } from "@/components/files/PreviewDialog";
import { useStats } from "@/components/dashboard/StatsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import type { PublicFileWithPreview } from "@/lib/files/preview";
import type { PublicFolder } from "@/lib/files/public-folder";
import type { FileStats } from "@/lib/files/stats";
import { cn } from "@/lib/utils";

type Sort = "date" | "name" | "size";
type Mode = "active" | "shared" | "trash";

const SORT_LABELS: Record<Sort, string> = {
  date: "Newest first",
  name: "Name",
  size: "Largest first",
};

const PAGE_TITLE: Record<Mode, string> = {
  active: "My Files",
  shared: "Shared",
  trash: "Trash",
};

const EMPTY_COPY: Record<Mode, { title: string; hint?: string }> = {
  active: {
    title: "No files yet",
    hint: "Drag a file into the box above to upload your first one.",
  },
  shared: { title: "Nothing shared yet", hint: "Files you make public will show up here." },
  trash: { title: "Trash is empty", hint: "Deleted files and folders show up here." },
};

type ListResponse = {
  files: PublicFileWithPreview[];
  nextCursor: string | null;
  stats: FileStats;
};

export function FileExplorer({
  mode = "active",
  folderId,
  folderName,
  initialFolders,
  initialFiles,
  initialNextCursor,
  initialStats,
}: {
  mode?: Mode;
  folderId?: string;
  folderName?: string;
  initialFolders?: PublicFolder[];
  initialFiles: PublicFileWithPreview[];
  initialNextCursor: string | null;
  initialStats: FileStats;
}) {
  const [files, setFiles] = useState(initialFiles);
  const [folders, setFolders] = useState(initialFolders ?? []);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const { setStats } = useStats();
  // Each page fetches its own fresh stats server-side; resync the shared
  // sidebar total whenever this component mounts with a new snapshot.
  useEffect(() => {
    setStats(initialStats);
  }, [initialStats, setStats]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("date");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [foldersCollapsed, setFoldersCollapsed] = useState(false);
  const [filesCollapsed, setFilesCollapsed] = useState(false);
  const [previewFile, setPreviewFile] = useState<PublicFileWithPreview | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const isFirstRun = useRef(true);

  const showFolders = mode === "active" ? !folderId : mode === "trash";
  const showDropzone = mode === "active";
  const showNewFolder = mode === "active" && !folderId;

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
  }, folderId);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    const timeout = setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams({ sort, scope: mode });
      if (query) params.set("q", query);
      if (mode === "active" && folderId) params.set("folderId", folderId);
      const { data } = await apiFetch<ListResponse>(`/api/files?${params}`);
      if (data) {
        setFiles(data.files);
        setNextCursor(data.nextCursor);
        setStats(data.stats);
      }
      setLoading(false);
    }, 300);
    return () => clearTimeout(timeout);
  }, [query, sort, mode, folderId, setStats]);

  async function loadMore() {
    if (!nextCursor) return;
    setLoadingMore(true);
    const params = new URLSearchParams({ sort, scope: mode, cursor: nextCursor });
    if (query) params.set("q", query);
    if (mode === "active" && folderId) params.set("folderId", folderId);
    const { data } = await apiFetch<ListResponse>(`/api/files?${params}`);
    if (data) {
      setFiles((current) => [...current, ...data.files]);
      setNextCursor(data.nextCursor);
    }
    setLoadingMore(false);
  }

  function handleUpdate(updated: PublicFileWithPreview) {
    // Moving a file elsewhere (or off shared status) drops it from this view.
    const stillBelongs =
      mode === "trash"
        ? Boolean(updated.deletedAt)
        : mode === "shared"
          ? updated.visibility === "PUBLIC" && !updated.deletedAt
          : (updated.folderId ?? undefined) === folderId && !updated.deletedAt;

    setFiles((current) =>
      stillBelongs
        ? current.map((file) => (file.id === updated.id ? updated : file))
        : current.filter((file) => file.id !== updated.id),
    );
  }

  function handleRemove(id: string, action: "trash" | "restore") {
    setFiles((current) => current.filter((file) => file.id !== id));
    // Trashing a file drops it out of the active count; restoring adds it
    // back. storageUsedBytes doesn't change either way - the file still
    // occupies the same S3 space while it's sitting in trash.
    setStats((current) => ({
      ...current,
      fileCount:
        action === "trash" ? Math.max(0, current.fileCount - 1) : current.fileCount + 1,
    }));
  }

  function handlePurge(id: string) {
    const removed = files.find((file) => file.id === id);
    setFiles((current) => current.filter((file) => file.id !== id));
    // The file was already excluded from fileCount while it sat in trash -
    // permanent delete only actually frees the S3 storage.
    if (removed) {
      setStats((current) => ({
        ...current,
        storageUsedBytes: Math.max(0, current.storageUsedBytes - removed.sizeBytes),
      }));
    }
  }

  function handleFolderCreated(folder: PublicFolder) {
    setFolders((current) => [...current, folder].sort((a, b) => a.name.localeCompare(b.name)));
  }

  function handleFolderUpdate(updated: PublicFolder) {
    setFolders((current) =>
      current.map((folder) => (folder.id === updated.id ? updated : folder)),
    );
  }

  function handleFolderRemove(id: string, action: "trash" | "restore" | "purge") {
    const affectedFiles = files.filter((file) => file.folderId === id);
    setFolders((current) => current.filter((folder) => folder.id !== id));
    setFiles((current) => current.filter((file) => file.folderId !== id));

    if (action === "trash") {
      setStats((current) => ({
        ...current,
        fileCount: Math.max(0, current.fileCount - affectedFiles.length),
      }));
    } else if (action === "restore") {
      setStats((current) => ({
        ...current,
        fileCount: current.fileCount + affectedFiles.length,
      }));
    } else {
      // purge: files were already excluded from fileCount while trashed -
      // permanent delete only frees their S3 storage.
      const bytes = affectedFiles.reduce((sum, file) => sum + file.sizeBytes, 0);
      setStats((current) => ({
        ...current,
        storageUsedBytes: Math.max(0, current.storageUsedBytes - bytes),
      }));
    }
  }

  const hasFoldersSection = showFolders && folders.length > 0;
  const isEmpty = files.length === 0 && !hasFoldersSection;
  const emptyCopy = EMPTY_COPY[mode];

  return (
    <div className="flex w-full flex-col gap-6 px-4 py-6 sm:px-6">
      {mode === "active" && folderId ? (
        <div className="flex min-w-0 items-center gap-2 text-2xl font-semibold text-foreground">
          <Link
            href="/dashboard"
            className="shrink-0 text-muted-foreground hover:text-foreground hover:underline"
          >
            My Files
          </Link>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
          <span className="truncate">{folderName}</span>
        </div>
      ) : (
        <h1 className="text-2xl font-semibold text-foreground">{PAGE_TITLE[mode]}</h1>
      )}

      {showDropzone && <FileDropzone onFiles={enqueue} />}
      <UploadQueueList items={uploadItems} onCancel={cancel} onDismiss={dismiss} />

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
          {showNewFolder && (
            <Button variant="outline" onClick={() => setNewFolderOpen(true)}>
              <FolderPlus className="h-4 w-4" />
              New folder
            </Button>
          )}
          <Select
            value={sort}
            onValueChange={(value) => setSort(value as Sort)}
            items={SORT_LABELS}
          >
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
            view === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "flex flex-col",
          )}
        >
          {Array.from({ length: view === "grid" ? 6 : 4 }).map((_, index) => (
            <Skeleton
              key={index}
              className={view === "grid" ? "h-40 rounded-2xl" : "h-14 rounded-2xl"}
            />
          ))}
        </div>
      ) : isEmpty ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border py-16 text-center">
          <p className="text-sm font-medium text-foreground">
            {query ? "No files match your search" : emptyCopy.title}
          </p>
          {!query && emptyCopy.hint && (
            <p className="text-sm text-muted-foreground">{emptyCopy.hint}</p>
          )}
        </div>
      ) : (
        <>
          {hasFoldersSection && (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setFoldersCollapsed((current) => !current)}
                className="-ml-3 flex w-fit cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold tracking-wide text-foreground uppercase transition-colors hover:bg-secondary"
              >
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-transform",
                    foldersCollapsed && "-rotate-90",
                  )}
                />
                Folders
              </button>
              {!foldersCollapsed && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  <AnimatePresence initial={false}>
                    {folders.map((folder) => (
                      <FolderCard
                        key={folder.id}
                        folder={folder}
                        mode={mode === "trash" ? "trash" : "active"}
                        onUpdate={handleFolderUpdate}
                        onRemove={handleFolderRemove}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}

          {files.length > 0 && (
            <div className="flex flex-col gap-3">
              {hasFoldersSection && (
                <button
                  type="button"
                  onClick={() => setFilesCollapsed((current) => !current)}
                  className="-ml-3 flex w-fit cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold tracking-wide text-foreground uppercase transition-colors hover:bg-secondary"
                >
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 transition-transform",
                      filesCollapsed && "-rotate-90",
                    )}
                  />
                  Files
                </button>
              )}
              {!filesCollapsed && (
                <div
                  className={cn(
                    "gap-3",
                    view === "grid"
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                      : "flex flex-col",
                  )}
                >
                  <AnimatePresence initial={false}>
                    {files.map((file) => (
                      <FileCard
                        key={file.id}
                        file={file}
                        view={view}
                        mode={mode}
                        onUpdate={handleUpdate}
                        onRemove={handleRemove}
                        onPurge={handlePurge}
                        onPreview={handlePreview}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}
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

      {showNewFolder && (
        <NewFolderDialog
          open={newFolderOpen}
          onClose={() => setNewFolderOpen(false)}
          onCreated={handleFolderCreated}
        />
      )}
    </div>
  );
}
