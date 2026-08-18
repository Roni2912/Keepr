import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth/require-user";
import { listFiles } from "@/lib/files/list";
import { withRequestLogging } from "@/lib/logger";
import { listFilesSchema } from "@/lib/validations/file.schema";

export async function GET(request: Request) {
  return withRequestLogging(request, "files.list", async () => {
    try {
      const user = await requireUser();

      const url = new URL(request.url);
      const query = listFilesSchema.parse(Object.fromEntries(url.searchParams));

      const result = await listFiles({ ownerId: user.id, ...query });
      return ok(result);
    } catch (error) {
      return fail(error);
    }
  });
}
