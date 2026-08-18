import { fail, ok } from "@/lib/api-response";
import { verifyPassword } from "@/lib/auth/password";
import { setAccessTokenCookie, setCsrfCookie, setRefreshTokenCookie } from "@/lib/auth/cookies";
import { signAccessToken, signRefreshToken } from "@/lib/auth/jwt";
import { createSession, newSessionId } from "@/lib/auth/session";
import { toPublicUser } from "@/lib/auth/user";
import { db } from "@/lib/db";
import { AuthError, RateLimitError } from "@/lib/errors";
import { requestMeta } from "@/lib/http";
import { withRequestLogging } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth.schema";

const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;

export async function POST(request: Request) {
  return withRequestLogging(request, "auth.login", async () => {
    try {
      const { userAgent, ip } = requestMeta(request);
      const { allowed, retryAfterSeconds } = rateLimit(
        `login:${ip ?? "unknown"}`,
        LOGIN_LIMIT,
        LOGIN_WINDOW_MS,
      );
      if (!allowed) {
        throw new RateLimitError(`Too many login attempts. Try again in ${retryAfterSeconds}s.`);
      }

      const body = loginSchema.parse(await request.json());

      const user = await db.user.findUnique({ where: { email: body.email } });
      const passwordValid = user ? await verifyPassword(body.password, user.passwordHash) : false;
      if (!user || !passwordValid) {
        // Same message either way - never reveal whether the email exists.
        throw new AuthError("Invalid email or password");
      }

      const sessionId = newSessionId();
      const refreshToken = await signRefreshToken({ sub: user.id, sessionId });
      await createSession({ id: sessionId, userId: user.id, refreshToken, userAgent, ip });
      const accessToken = await signAccessToken({ sub: user.id });

      await setAccessTokenCookie(accessToken);
      await setRefreshTokenCookie(refreshToken);
      await setCsrfCookie();

      return ok({ user: toPublicUser(user) }, { message: "Signed in successfully" });
    } catch (error) {
      return fail(error);
    }
  });
}
