import { Skeleton } from "@/components/ui/skeleton";

export function ExplorerSkeleton({ showDropzone = false }: { showDropzone?: boolean }) {
  return (
    <div className="flex w-full flex-col gap-6 px-4 py-6 sm:px-6">
      <Skeleton className="h-8 w-40" />
      {showDropzone && <Skeleton className="h-32 w-full rounded-3xl" />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-10 w-full max-w-xs rounded-lg" />
        <Skeleton className="h-10 w-40 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-40 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
