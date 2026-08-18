import { getCurrentUser } from "@/lib/auth/current-user";
import { AuthError } from "@/lib/errors";

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new AuthError();
  return user;
}
