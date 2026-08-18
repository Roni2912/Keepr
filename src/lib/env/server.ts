import { z } from "zod";

/**
 * Server-only env access. Each feature area (db, auth, s3, redis) is
 * validated lazily and independently the first time it's used, and the
 * parsed result is cached — so, e.g., the landing page can render with no
 * env vars set at all, while a route that actually touches Postgres fails
 * fast with a clear message naming the missing variable, instead of a
 * confusing downstream error.
 *
 * Never import this module from a "use client" component — importing it
 * anywhere in a client bundle would be a build-time signal something is
 * wrong, since none of these values are meant to reach the browser.
 */

function memo<T>(parse: () => T): () => T {
  let cached: T | undefined;
  return () => {
    if (cached === undefined) cached = parse();
    return cached;
  };
}

const dbSchema = z.object({
  DATABASE_URL: z.url(),
});

export const getDbEnv = memo(() => dbSchema.parse(process.env));

const authSchema = z.object({
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  CSRF_SECRET: z.string().min(32),
});

export const getAuthEnv = memo(() => authSchema.parse(process.env));

const s3Schema = z.object({
  AWS_REGION: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  S3_BUCKET_NAME: z.string().min(1),
});

export const getS3Env = memo(() => s3Schema.parse(process.env));

const redisSchema = z.object({
  UPSTASH_REDIS_REST_URL: z.url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
});

export const getRedisEnv = memo(() => redisSchema.parse(process.env));
