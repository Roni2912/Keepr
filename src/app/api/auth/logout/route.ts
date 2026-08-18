import { fail, ok } from "@/lib/api-response";
import { clearAuthCookies, getRefreshTokenCookie } from "@/lib/auth/cookies";
import { requireCsrf } from "@/lib/auth/require-csrf";
import { verifyRefreshToken } from "@/lib/auth/jwt";
import { revokeSession } from "@/lib/auth/session";
import { withRequestLogging } from "@/lib/logger";

export async function POST(request: Request) {
  return withRequestLogging(request, "auth.logout", async () => {
    try {
      await requireCsrf(request);

      const token = await getRefreshTokenCookie();
      if (token) {
        const payload = await verifyRefreshToken(token);
        if (payload) await revokeSession(payload.sessionId);
      }

      await clearAuthCookies();
      return ok({ success: true }, { message: "Signed out successfully" });
    } catch (error) {
      return fail(error);
    }
  });
}
