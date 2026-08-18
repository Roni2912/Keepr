import { cache } from "react";
import { getAccessTokenCookie } from "@/lib/auth/cookies";
import { verifyAccessToken } from "@/lib/auth/jwt";
import { toPublicUser } from "@/lib/auth/user";
import { db } from "@/lib/db";

/**
 * `cache()` dedupes this within a single request/render pass, so a layout
 * and its page can both call it without a duplicate DB round-trip.
 */
export const getCurrentUser = cache(async () => {
  const token = await getAccessTokenCookie();
  if (!token) return null;

  const payload = await verifyAccessToken(token);
  if (!payload) return null;

  const user = await db.user.findUnique({ where: { id: payload.sub } });
  return user ? toPublicUser(user) : null;
});
