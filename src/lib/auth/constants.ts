/**
 * Cookie/header names only - no server-only imports here, so this module
 * is safe to import from client components (e.g. to read the non-httpOnly
 * CSRF cookie and echo it back in a request header).
 */
export const ACCESS_COOKIE_NAME = "keepr_access_token";
export const REFRESH_COOKIE_NAME = "keepr_refresh_token";
export const CSRF_COOKIE_NAME = "keepr_csrf_token";
export const CSRF_HEADER_NAME = "x-csrf-token";
