import { createHash, randomUUID } from "node:crypto";
import { db } from "@/lib/db";

const REFRESH_TOKEN_TTL_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * Refresh tokens are already high-entropy signed JWTs, so a plain SHA-256
 * digest (not bcrypt) is the right tool here: it's deterministic, so a
 * presented token can be looked up by exact hash match, and brute-forcing
 * a 256-bit random token is infeasible regardless of hash speed.
 */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function newSessionId() {
  return randomUUID();
}

export async function createSession(params: {
  id: string;
  userId: string;
  refreshToken: string;
  userAgent?: string | null;
  ip?: string | null;
}) {
  return db.session.create({
    data: {
      id: params.id,
      userId: params.userId,
      refreshTokenHash: hashToken(params.refreshToken),
      userAgent: params.userAgent ?? undefined,
      ip: params.ip ?? undefined,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    },
  });
}

export async function findActiveSession(sessionId: string) {
  const session = await db.session.findUnique({ where: { id: sessionId } });
  if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
    return null;
  }
  return session;
}

export async function revokeSession(sessionId: string) {
  await db.session.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
