import { FileExplorer } from "@/components/files/FileExplorer";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listFiles } from "@/lib/files/list";
import { listFolders } from "@/lib/files/list-folders";
import { FREE_TIER_QUOTA_BYTES } from "@/lib/validations/file.schema";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const [result, folders] = user
    ? await Promise.all([
        listFiles({ ownerId: user.id, limit: 30, sort: "date" }),
        listFolders(user.id, "active"),
      ])
    : [
        {
          files: [],
          nextCursor: null,
          stats: { fileCount: 0, storageUsedBytes: 0, storageQuotaBytes: FREE_TIER_QUOTA_BYTES },
        },
        [],
      ];

  return (
    <FileExplorer
      mode="active"
      initialFolders={folders}
      initialFiles={result.files}
      initialNextCursor={result.nextCursor}
      initialStats={result.stats}
    />
  );
}
