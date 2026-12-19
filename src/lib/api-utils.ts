import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/current-user";
import type { UserSummary } from "@/types/docs";

export function jsonError(
  message: string,
  status = 400,
  details?: unknown
): NextResponse {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status }
  );
}

export function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function requireAuthenticatedUser(): Promise<
  | { user: UserSummary; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: jsonError("Authentication required. Please sign in.", 401),
    };
  }
  return { user };
}
