import { fail, ok } from "@/lib/api-response";
import {
  CSRF_HEADER,
  clearAuthCookies,
  getCsrfCookie,
  getRefreshTokenCookie,
  verifyCsrf,
} from "@/lib/auth/cookies";
import { verifyRefreshToken } from "@/lib/auth/jwt";
import { revokeSession } from "@/lib/auth/session";
import { AuthError } from "@/lib/errors";
import { withRequestLogging } from "@/lib/logger";

export async function POST(request: Request) {
  return withRequestLogging(request, "auth.logout", async () => {
    try {
      const csrfCookie = await getCsrfCookie();
      if (!verifyCsrf(request.headers.get(CSRF_HEADER), csrfCookie)) {
        throw new AuthError("Invalid CSRF token");
      }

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
