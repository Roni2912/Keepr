import { z } from "zod";
import { fail, ok } from "@/lib/api-response";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { listFolders } from "@/lib/files/list-folders";
import { toPublicFolder } from "@/lib/files/public-folder";
import { withRequestLogging } from "@/lib/logger";
import { createFolderSchema } from "@/lib/validations/file.schema";

const listFoldersQuerySchema = z.object({
  scope: z.enum(["active", "trash"]).default("active"),
});

export async function GET(request: Request) {
  return withRequestLogging(request, "folders.list", async () => {
    try {
      const user = await requireUser();
      const url = new URL(request.url);
      const { scope } = listFoldersQuerySchema.parse(Object.fromEntries(url.searchParams));

      const folders = await listFolders(user.id, scope);
      return ok({ folders });
    } catch (error) {
      return fail(error);
    }
  });
}

export async function POST(request: Request) {
  return withRequestLogging(request, "folders.create", async () => {
    try {
      const user = await requireUser();
      await requireCsrf(request);

      const body = createFolderSchema.parse(await request.json());
      const folder = await db.folder.create({
        data: { ownerId: user.id, name: body.name },
      });

      return ok({ folder: toPublicFolder(folder) }, { status: 201, message: "Folder created" });
    } catch (error) {
      return fail(error);
    }
  });
}
