import { CSRF_HEADER, getCsrfCookie, verifyCsrf } from "@/lib/auth/cookies";
import { AuthError } from "@/lib/errors";

export async function requireCsrf(request: Request) {
  const valid = verifyCsrf(request.headers.get(CSRF_HEADER), await getCsrfCookie());
  if (!valid) throw new AuthError("Invalid CSRF token");
}
