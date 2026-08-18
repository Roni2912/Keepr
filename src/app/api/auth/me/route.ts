import { fail, ok } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AuthError } from "@/lib/errors";
import { withRequestLogging } from "@/lib/logger";

export async function GET(request: Request) {
  return withRequestLogging(request, "auth.me", async () => {
    try {
      const user = await getCurrentUser();
      if (!user) throw new AuthError();
      return ok({ user });
    } catch (error) {
      return fail(error);
    }
  });
}
