import { signAccessToken, signRefreshToken, verifyRefreshToken } from "@/lib/auth/jwt";
import { createSession, findActiveSession, hashToken, newSessionId, revokeSession } from "@/lib/auth/session";

export type RotateResult = {
  accessToken: string;
  refreshToken: string;
};

// Shared by the refresh route and proxy.ts's silent-refresh path. Null means invalid/expired/mismatched.
export async function rotateSession(
  refreshToken: string,
  meta: { userAgent?: string | null; ip?: string | null },
): Promise<RotateResult | null> {
  const payload = await verifyRefreshToken(refreshToken);
  if (!payload) return null;

  const session = await findActiveSession(payload.sessionId);
  if (!session || session.userId !== payload.sub) return null;

  if (session.refreshTokenHash !== hashToken(refreshToken)) {
    await revokeSession(session.id);
    return null;
  }

  await revokeSession(session.id);

  const sessionId = newSessionId();
  const newRefreshToken = await signRefreshToken({ sub: payload.sub, sessionId });
  await createSession({
    id: sessionId,
    userId: payload.sub,
    refreshToken: newRefreshToken,
    userAgent: meta.userAgent,
    ip: meta.ip,
  });
  const accessToken = await signAccessToken({ sub: payload.sub });

  return { accessToken, refreshToken: newRefreshToken };
}
