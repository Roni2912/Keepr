import { fail, ok } from "@/lib/api-response";
import { hashPassword } from "@/lib/auth/password";
import { setAccessTokenCookie, setCsrfCookie, setRefreshTokenCookie } from "@/lib/auth/cookies";
import { signAccessToken, signRefreshToken } from "@/lib/auth/jwt";
import { createSession, newSessionId } from "@/lib/auth/session";
import { toPublicUser } from "@/lib/auth/user";
import { db } from "@/lib/db";
import { ConflictError, RateLimitError } from "@/lib/errors";
import { requestMeta } from "@/lib/http";
import { withRequestLogging } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validations/auth.schema";

const REGISTER_LIMIT = 5;
const REGISTER_WINDOW_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  return withRequestLogging(request, "auth.register", async () => {
    try {
      const { userAgent, ip } = requestMeta(request);
      const { allowed, retryAfterSeconds } = rateLimit(
        `register:${ip ?? "unknown"}`,
        REGISTER_LIMIT,
        REGISTER_WINDOW_MS,
      );
      if (!allowed) {
        throw new RateLimitError(`Too many accounts created. Try again in ${retryAfterSeconds}s.`);
      }

      const body = registerSchema.parse(await request.json());

      const existing = await db.user.findUnique({ where: { email: body.email } });
      if (existing) {
        throw new ConflictError("An account with this email already exists");
      }

      const user = await db.user.create({
        data: {
          email: body.email,
          passwordHash: await hashPassword(body.password),
          name: body.name,
        },
      });

      const sessionId = newSessionId();
      const refreshToken = await signRefreshToken({ sub: user.id, sessionId });
      await createSession({ id: sessionId, userId: user.id, refreshToken, userAgent, ip });
      const accessToken = await signAccessToken({ sub: user.id });

      await setAccessTokenCookie(accessToken);
      await setRefreshTokenCookie(refreshToken);
      await setCsrfCookie();

      return ok(
        { user: toPublicUser(user) },
        { status: 201, message: "Account created successfully" },
      );
    } catch (error) {
      return fail(error);
    }
  });
}
