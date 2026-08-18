import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE_NAME } from "@/lib/auth/constants";
import { verifyAccessToken } from "@/lib/auth/jwt";

/**
 * Route protection runs here, before any protected page renders server-side,
 * so there is no flash of protected content. This only checks the access
 * token's signature and expiry (fast, edge-compatible via `jose`) - it does
 * not hit Postgres. A page whose session was revoked server-side but whose
 * access token has not yet expired (up to 15 minutes) still passes this
 * check; that trade-off is inherent to short-lived JWT access tokens.
 */
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const payload = token ? await verifyAccessToken(token) : null;

  if (!payload) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
