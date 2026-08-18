import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import {
  ACCESS_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  LEGACY_REFRESH_COOKIE_PATH,
  REFRESH_COOKIE_NAME,
  accessCookieOptions,
  csrfCookieOptions,
  refreshCookieOptions,
} from "@/lib/auth/constants";

export const ACCESS_COOKIE = ACCESS_COOKIE_NAME;
export const REFRESH_COOKIE = REFRESH_COOKIE_NAME;
export const CSRF_COOKIE = CSRF_COOKIE_NAME;
export const CSRF_HEADER = CSRF_HEADER_NAME;

export async function setAccessTokenCookie(token: string) {
  (await cookies()).set(ACCESS_COOKIE, token, accessCookieOptions);
}

export async function setRefreshTokenCookie(token: string) {
  const store = await cookies();
  store.set(REFRESH_COOKIE, "", { path: LEGACY_REFRESH_COOKIE_PATH, maxAge: 0 });
  store.set(REFRESH_COOKIE, token, refreshCookieOptions);
}

export async function setCsrfCookie() {
  const token = randomBytes(32).toString("hex");
  (await cookies()).set(CSRF_COOKIE, token, csrfCookieOptions);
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
  store.set(REFRESH_COOKIE, "", { path: "/", maxAge: 0 });
  store.set(REFRESH_COOKIE, "", { path: LEGACY_REFRESH_COOKIE_PATH, maxAge: 0 });
  store.delete(CSRF_COOKIE);
}
