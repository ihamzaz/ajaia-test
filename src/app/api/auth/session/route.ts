import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/current-user";
import { DEMO_USERS, ensureSeedData } from "@/lib/seed";

export async function GET() {
  try {
    await ensureSeedData();
    const user = await getCurrentUser();
    return NextResponse.json({
      user,
      demoUsers: DEMO_USERS,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to initialize session";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
