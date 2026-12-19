import { NextResponse } from "next/server";
import { jsonError, requireAuthenticatedUser } from "@/lib/api-utils";
import { connectToDatabase } from "@/lib/db";
import { serializeUser } from "@/lib/serializer";
import { UserModel } from "@/models/User";

export async function GET() {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.errorResponse) return auth.errorResponse;

    await connectToDatabase();
    const users = await UserModel.find({}, { passwordHash: 0 })
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      users: users.map((u) => serializeUser(u)),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load users.";
    return jsonError(message, 500);
  }
}
