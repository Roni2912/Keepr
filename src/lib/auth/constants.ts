// No server-only imports - safe to import from client components and proxy.ts.
export const ACCESS_COOKIE_NAME = "keepr_access_token";
export const REFRESH_COOKIE_NAME = "keepr_refresh_token";
export const CSRF_COOKIE_NAME = "keepr_csrf_token";
export const CSRF_HEADER_NAME = "x-csrf-token";

export const ACCESS_MAX_AGE_SECONDS = 15 * 60;
export const REFRESH_MAX_AGE_SECONDS = 14 * 24 * 60 * 60;

// Old scope for the refresh cookie - expired alongside new sets so stale browsers self-heal.
export const LEGACY_REFRESH_COOKIE_PATH = "/api/auth/refresh";

const isProduction = process.env.NODE_ENV === "production";

export const accessCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "strict" as const,
  path: "/",
  maxAge: ACCESS_MAX_AGE_SECONDS,
};

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "strict" as const,
  // Site-wide, not scoped to /api/auth/refresh - proxy.ts needs it on every protected route.
  path: "/",
  maxAge: REFRESH_MAX_AGE_SECONDS,
};

export const csrfCookieOptions = {
  httpOnly: false,
  secure: isProduction,
  sameSite: "strict" as const,
  path: "/",
  maxAge: REFRESH_MAX_AGE_SECONDS,
};
