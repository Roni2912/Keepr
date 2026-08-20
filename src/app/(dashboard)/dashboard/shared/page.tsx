import { redirect } from "next/navigation";
import { FileExplorer } from "@/components/files/FileExplorer";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listFiles } from "@/lib/files/list";

export default async function SharedPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const result = await listFiles({ ownerId: user.id, limit: 30, sort: "date", scope: "shared" });

  return (
    <FileExplorer
      mode="shared"
      initialFiles={result.files}
      initialNextCursor={result.nextCursor}
      initialStats={result.stats}
    />
  );
}
