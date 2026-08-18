import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { withRequestLogging } from "@/lib/logger";

export async function GET(request: Request) {
  return withRequestLogging(request, "health.check", async () => {
    try {
      await db.$queryRaw`SELECT 1`;
      return NextResponse.json({ data: { status: "ok", db: "up" } });
    } catch {
      return NextResponse.json(
        { error: { code: "DB_UNAVAILABLE", message: "Database is unreachable" } },
        { status: 503 },
      );
    }
  });
}
