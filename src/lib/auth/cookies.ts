import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import {
  ACCESS_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  REFRESH_COOKIE_NAME,
} from "@/lib/auth/constants";

/**
 * Cookie-based auth, never localStorage/sessionStorage: an access token
 * (short-lived) and a refresh token (long-lived, scoped to the refresh
 * route only) are both httpOnly so client JS can never read them, closing
 * off the XSS-token-theft vector. CSRF is mitigated with a double-submit
 * token: a non-httpOnly cookie the client echoes back in a custom header on
 * every state-changing request, verified server-side in `verifyCsrf`.
 */

export const ACCESS_COOKIE = ACCESS_COOKIE_NAME;
export const REFRESH_COOKIE = REFRESH_COOKIE_NAME;
export const CSRF_COOKIE = CSRF_COOKIE_NAME;
export const CSRF_HEADER = CSRF_HEADER_NAME;

const isProduction = process.env.NODE_ENV === "production";

const ACCESS_MAX_AGE = 15 * 60;
const REFRESH_MAX_AGE = 14 * 24 * 60 * 60;

export async function setAccessTokenCookie(token: string) {
  (await cookies()).set(ACCESS_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/",
    maxAge: ACCESS_MAX_AGE,
  });
}

export async function setRefreshTokenCookie(token: string) {
  (await cookies()).set(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/api/auth/refresh",
    maxAge: REFRESH_MAX_AGE,
  });
}

export async function setCsrfCookie() {
  const token = randomBytes(32).toString("hex");
  (await cookies()).set(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: isProduction,
    sameSite: "strict",
    path: "/",
    maxAge: REFRESH_MAX_AGE,
  });
  return token;
}

export async function getAccessTokenCookie() {
  return (await cookies()).get(ACCESS_COOKIE)?.value;
}

export async function getRefreshTokenCookie() {
  return (await cookies()).get(REFRESH_COOKIE)?.value;
}

export async function getCsrfCookie() {
  return (await cookies()).get(CSRF_COOKIE)?.value;
}

export function verifyCsrf(headerValue: string | null, cookieValue: string | undefined) {
  return Boolean(headerValue) && headerValue === cookieValue;
}

export async function clearAuthCookies() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.set(REFRESH_COOKIE, "", { path: "/api/auth/refresh", maxAge: 0 });
  store.delete(CSRF_COOKIE);
}
