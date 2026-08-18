import { z, ZodError } from "zod";
import { logger } from "@/lib/logger";

// Server-only. Each feature area validates lazily on first use, so missing S3
// keys don't crash routes that never touch S3. Never import from "use client".
function memo<T>(scope: string, parse: () => T): () => T {
  let cached: T | undefined;
  return () => {
    if (cached === undefined) {
      try {
        cached = parse();
      } catch (error) {
        // Detail stays server-side; callers only ever see a generic 500 via fail().
        if (error instanceof ZodError) {
          logger.error({
            activity: "env.invalid",
            scope,
            issues: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
          });
        }
        throw new Error(`Missing or invalid environment configuration for: ${scope}`);
      }
    }
    return cached;
  };
}

const dbSchema = z.object({
  DATABASE_URL: z.url(),
});

export const getDbEnv = memo("db", () => dbSchema.parse(process.env));

const authSchema = z.object({
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  CSRF_SECRET: z.string().min(32),
});

export const getAuthEnv = memo("auth", () => authSchema.parse(process.env));

const s3Schema = z.object({
  AWS_REGION: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  S3_BUCKET_NAME: z.string().min(1),
});

export const getS3Env = memo("s3", () => s3Schema.parse(process.env));
