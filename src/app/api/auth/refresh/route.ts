import { fail, ok } from "@/lib/api-response";
import {
  getRefreshTokenCookie,
  setAccessTokenCookie,
  setCsrfCookie,
  setRefreshTokenCookie,
} from "@/lib/auth/cookies";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "@/lib/auth/jwt";
import { createSession, findActiveSession, hashToken, newSessionId, revokeSession } from "@/lib/auth/session";
import { AuthError } from "@/lib/errors";
import { requestMeta } from "@/lib/http";
import { withRequestLogging } from "@/lib/logger";

export async function POST(request: Request) {
  return withRequestLogging(request, "auth.refresh", async () => {
    try {
      const token = await getRefreshTokenCookie();
      if (!token) throw new AuthError("No refresh token");

      const payload = await verifyRefreshToken(token);
      if (!payload) throw new AuthError("Invalid refresh token");

      const session = await findActiveSession(payload.sessionId);
      if (!session || session.userId !== payload.sub) {
        throw new AuthError("Session expired or revoked");
      }

      if (session.refreshTokenHash !== hashToken(token)) {
        // Presented token doesn't match what we issued for this session,
        // treat as potential theft and kill the session rather than
        // silently ignoring the mismatch.
        await revokeSession(session.id);
        throw new AuthError("Session invalidated");
      }

      await revokeSession(session.id);

      const sessionId = newSessionId();
      const { userAgent, ip } = requestMeta(request);
      const refreshToken = await signRefreshToken({ sub: payload.sub, sessionId });
      await createSession({ id: sessionId, userId: payload.sub, refreshToken, userAgent, ip });
      const accessToken = await signAccessToken({ sub: payload.sub });

      await setAccessTokenCookie(accessToken);
      await setRefreshTokenCookie(refreshToken);
      await setCsrfCookie();

      return ok({ success: true });
    } catch (error) {
      return fail(error);
    }
  });
}
