import { z } from "zod";

/**
 * Client-safe env access. Only variables prefixed NEXT_PUBLIC_ end up in the
 * browser bundle — anything else belongs in `env/server.ts` instead.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
});

export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
});
