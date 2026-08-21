import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE_NAME,
  LEGACY_REFRESH_COOKIE_PATH,
  REFRESH_COOKIE_NAME,
  accessCookieOptions,
  refreshCookieOptions,
} from "@/lib/auth/constants";
import { verifyAccessToken } from "@/lib/auth/jwt";
import { rotateSession } from "@/lib/auth/rotate-session";

// Runs on every page that cares about auth state. Expired access token +
// valid refresh token silently rotates the session instead of showing the
// visitor as logged out; only /dashboard forces a redirect when there's no
// valid session at all.
export async function proxy(request: NextRequest) {
  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const accessPayload = accessToken ? await verifyAccessToken(accessToken) : null;

  if (accessPayload) {
    return NextResponse.next();
  }

  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  const rotated = refreshToken
    ? await rotateSession(refreshToken, {
        userAgent: request.headers.get("user-agent"),
        ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      })
    : null;

  if (rotated) {
    const requestHeaders = withUpdatedCookieHeader(request, {
      [ACCESS_COOKIE_NAME]: rotated.accessToken,
      [REFRESH_COOKIE_NAME]: rotated.refreshToken,
    });
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.cookies.set(ACCESS_COOKIE_NAME, rotated.accessToken, accessCookieOptions);
    response.cookies.set(REFRESH_COOKIE_NAME, "", { path: LEGACY_REFRESH_COOKIE_PATH, maxAge: 0 });
    response.cookies.set(REFRESH_COOKIE_NAME, rotated.refreshToken, refreshCookieOptions);
    return response;
  }

  // No valid session. /dashboard is protected, so bounce to /login. Public
  // pages (landing, login, register) just render as logged-out - they don't
  // require a session, and forcing a redirect here would break anonymous
  // visitors landing on "/".
  if (!request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

function withUpdatedCookieHeader(request: NextRequest, updates: Record<string, string>): Headers {
  const jar = new Map(request.cookies.getAll().map((cookie) => [cookie.name, cookie.value]));
  for (const [name, value] of Object.entries(updates)) jar.set(name, value);

  const headers = new Headers(request.headers);
  headers.set(
    "cookie",
    Array.from(jar, ([name, value]) => `${name}=${value}`).join("; "),
  );
  return headers;
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/login", "/register"],
};
