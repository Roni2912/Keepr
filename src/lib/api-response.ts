import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

export function ok<T>(data: T, options: { status?: number; message?: string } = {}) {
  return NextResponse.json({ data, message: options.message }, { status: options.status ?? 200 });
}

/**
 * Maps any thrown value to the { error: { code, message, fields? } }
 * envelope with the right HTTP status - AppError subclasses pass their own
 * status through, Zod validation errors become 400s with field messages,
 * and anything unexpected is logged with its real detail server-side but
 * returned to the client as a generic 500.
 */
export function fail(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message, fields: error.fields } },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      fields[issue.path.map(String).join(".") || "_"] = issue.message;
    }
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Validation failed", fields } },
      { status: 400 },
    );
  }

  logger.error({
    activity: "unhandled.error",
    err: error instanceof Error ? error.stack : String(error),
  });
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
    { status: 500 },
  );
}
