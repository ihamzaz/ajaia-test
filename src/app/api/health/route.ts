import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { resolveAppEnv } from "@/lib/env";

export async function GET() {
  let envMode: string = "unknown";
  try {
    envMode = resolveAppEnv();
    await connectToDatabase();
    return NextResponse.json({
      ok: true,
      env: envMode,
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";
    return NextResponse.json(
      {
        ok: false,
        env: envMode,
        database: "error",
        error: message,
      },
      { status: 503 }
    );
  }
}
