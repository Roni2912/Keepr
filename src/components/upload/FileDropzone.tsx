"use client";

import { UploadCloud } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { toast } from "sonner";
import { isDangerousFile, MAX_FILE_SIZE_BYTES } from "@/lib/validations/file.schema";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

function filterValid(files: File[]): File[] {
  const valid: File[] = [];
  for (const file of files) {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error(`"${file.name}" is too large (max ${formatBytes(MAX_FILE_SIZE_BYTES)})`);
      continue;
    }
    if (isDangerousFile(file.name, file.type)) {
      toast.error(`"${file.name}" is not an allowed file type`);
      continue;
    }
    valid.push(file);
  }
  return valid;
}

export function FileDropzone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 0) {
      const valid = filterValid(Array.from(event.dataTransfer.files));
      if (valid.length > 0) onFiles(valid);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files && event.target.files.length > 0) {
      const valid = filterValid(Array.from(event.target.files));
      if (valid.length > 0) onFiles(valid);
    }
    event.target.value = "";
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => event.key === "Enter" && inputRef.current?.click()}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition-colors",
        isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
      )}
    >
      <UploadCloud className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium text-foreground">
        Drag and drop files here, or click to browse
      </p>
      <p className="text-xs text-muted-foreground">
        Up to {formatBytes(MAX_FILE_SIZE_BYTES)} per file
      </p>
      <input ref={inputRef} type="file" multiple className="hidden" onChange={handleChange} />
    </div>
  );
}
