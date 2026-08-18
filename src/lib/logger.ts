import pino from "pino";

// Single-line JSON in every environment - identical locally and on Vercel
// (Vercel captures stdout directly into its own log viewer, no file needed).
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "debug"),
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level: (label) => ({ level: label }),
  },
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
});

export type RouteResult = {
  status: number;
};

// Logs { time, activity, method, path, status, durationMs }; rethrows so the route's own error handling still runs.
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
      message: `${method} ${path} -> ${result.status}`,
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
      message: `${method} ${path} -> 500`,
    });
    throw error;
  }
}
