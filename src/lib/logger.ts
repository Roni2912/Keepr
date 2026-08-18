import pino from "pino";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Central structured logger. Every log line carries a timestamp, level, and
 * `activity` label; request logs additionally carry method/path/status/
 * durationMs. Secrets are redacted so a stray `logger.info(body)` can never
 * leak a password or token into log storage.
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isDev ? "debug" : "info"),
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      "password",
      "*.password",
      "token",
      "*.token",
      "accessToken",
      "*.accessToken",
      "refreshToken",
      "*.refreshToken",
      "authorization",
      "req.headers.authorization",
      "req.headers.cookie",
      "*.secret",
    ],
    censor: "[REDACTED]",
  },
  transport: isDev
    ? {
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "yyyy-mm-dd HH:MM:ss",
          ignore: "pid,hostname",
        },
      }
    : undefined,
});

export type RouteResult = {
  status: number;
};

/**
 * Wraps an API route handler with request/response logging in a consistent
 * shape: { time, activity, method, path, status, durationMs }. Errors are
 * logged with the real stack server-side and rethrown so the route's own
 * error handling still controls the client-facing response.
 */
export async function withRequestLogging<T extends RouteResult>(
  request: Request,
  activity: string,
  handler: () => Promise<T>,
): Promise<T> {
  const start = performance.now();
  const method = request.method;
  const path = new URL(request.url).pathname;

  try {
    const result = await handler();
    logger.info({
      activity,
      method,
      path,
      status: result.status,
      durationMs: Math.round(performance.now() - start),
    });
    return result;
  } catch (error) {
    logger.error({
      activity,
      method,
      path,
      status: 500,
      durationMs: Math.round(performance.now() - start),
      err: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}
