"use client";

import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "@/lib/auth/constants";

type ApiEnvelope<T> =
  | { data: T; message?: string; error?: undefined }
  | {
      data?: undefined;
      message?: undefined;
      error: { code: string; message: string; fields?: Record<string, string> };
    };

function readCsrfCookie(): string | null {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${CSRF_COOKIE_NAME}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Fetch wrapper for our own API routes: always sends JSON, always echoes
 * the CSRF cookie back as a header for state-changing requests, and always
 * parses the { data } / { error } envelope every route returns.
 */
export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<ApiEnvelope<T>> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const csrf = readCsrfCookie();
  if (csrf) headers.set(CSRF_HEADER_NAME, csrf);

  const response = await fetch(path, { ...init, headers, credentials: "same-origin" });
  const body = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!body) {
    return {
      error: { code: "NETWORK_ERROR", message: "Unexpected response from server" },
    };
  }
  return body;
}

/**
 * Same as apiFetch, but rejects on the { error } branch instead of returning
 * it - lets a mutation be handed straight to sonner's toast.promise() so
 * every rename/move/delete/restore shows a loading toast that flips to
 * success or error, instead of appearing to do nothing while it's in flight.
 */
export async function apiMutate<T>(path: string, init: RequestInit = {}): Promise<{ data: T; message?: string }> {
  const result = await apiFetch<T>(path, init);
  if (result.error) throw new Error(result.error.message);
  return result;
}
