import { notFound, redirect } from "next/navigation";
import { FileExplorer } from "@/components/files/FileExplorer";
import { getCurrentUser } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { listFiles } from "@/lib/files/list";

export default async function FolderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const folder = await db.folder.findUnique({ where: { id } });
  if (!folder || folder.ownerId !== user.id || folder.deletedAt) {
    notFound();
  }

  const result = await listFiles({
    ownerId: user.id,
    limit: 30,
    sort: "date",
    scope: "active",
    folderId: id,
  });

  return (
    <FileExplorer
      mode="active"
      folderId={id}
      folderName={folder.name}
      initialFiles={result.files}
      initialNextCursor={result.nextCursor}
      initialStats={result.stats}
    />
  );
}
