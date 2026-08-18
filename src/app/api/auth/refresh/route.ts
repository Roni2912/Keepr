import { fail, ok } from "@/lib/api-response";
import { getRefreshTokenCookie, setAccessTokenCookie, setCsrfCookie, setRefreshTokenCookie } from "@/lib/auth/cookies";
import { rotateSession } from "@/lib/auth/rotate-session";
import { AuthError } from "@/lib/errors";
import { requestMeta } from "@/lib/http";
import { withRequestLogging } from "@/lib/logger";

export async function POST(request: Request) {
  return withRequestLogging(request, "auth.refresh", async () => {
    try {
      const token = await getRefreshTokenCookie();
      if (!token) throw new AuthError("No refresh token");

      const rotated = await rotateSession(token, requestMeta(request));
      if (!rotated) throw new AuthError("Session expired or revoked");

      await setAccessTokenCookie(rotated.accessToken);
      await setRefreshTokenCookie(rotated.refreshToken);
      await setCsrfCookie();

      return ok({ success: true });
    } catch (error) {
      return fail(error);
    }
  });
}
