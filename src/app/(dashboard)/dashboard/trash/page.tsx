import { redirect } from "next/navigation";
import { FileExplorer } from "@/components/files/FileExplorer";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listFiles } from "@/lib/files/list";
import { listFolders } from "@/lib/files/list-folders";

export default async function TrashPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [result, folders] = await Promise.all([
    listFiles({ ownerId: user.id, limit: 30, sort: "date", scope: "trash" }),
    listFolders(user.id, "trash"),
  ]);

  return (
    <FileExplorer
      mode="trash"
      initialFolders={folders}
      initialFiles={result.files}
      initialNextCursor={result.nextCursor}
      initialStats={result.stats}
    />
  );
}
