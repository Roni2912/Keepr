import { notFound } from "next/navigation";
import { FilePreviewContent } from "@/components/files/FilePreviewContent";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatBytes } from "@/lib/format";
import { isPreviewable } from "@/lib/files/preview";
import { createPreviewUrl } from "@/lib/s3/presign";

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const file = await db.file.findUnique({ where: { shareToken: token } });

  if (!file || file.visibility !== "PUBLIC" || file.status !== "UPLOADED" || file.deletedAt) {
    notFound();
  }

  const previewUrl = isPreviewable(file.mimeType)
    ? await createPreviewUrl({ key: file.storageKey })
    : null;

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-6 bg-background px-4 py-10">
      <Logo className="text-lg" />
      <div className="flex w-full max-w-lg flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <FilePreviewContent mimeType={file.mimeType} previewUrl={previewUrl} name={file.originalName} />
        <div>
          <p className="break-all font-medium text-foreground">{file.originalName}</p>
          <p className="text-sm text-muted-foreground">{formatBytes(Number(file.sizeBytes))}</p>
        </div>
        <ButtonLink href={`/api/share/${token}/download`} size="lg" className="w-full">
          Download
        </ButtonLink>
        <p className="text-xs text-muted-foreground">Shared via Keepr</p>
      </div>
    </div>
  );
}
