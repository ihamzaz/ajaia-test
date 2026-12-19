import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getSessionCookieOptions,
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { jsonError } from "@/lib/api-utils";
import { connectToDatabase } from "@/lib/db";
import { serializeUser } from "@/lib/serializer";
import { UserModel } from "@/models/User";

const AVATAR_COLORS = ["#4F46E5", "#0D9488", "#D97706", "#2563EB", "#9333EA", "#E11D48"];

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(128),
  roleTitle: z.string().trim().max(80).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid registration input.",
        400
      );
    }

    await connectToDatabase();

    const email = parsed.data.email.toLowerCase();
    const existing = await UserModel.findOne({ email }).lean();
    if (existing) {
      return jsonError(
        "An account with this email already exists. Please sign in.",
        409
      );
    }

    const avatarColor =
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const userDoc = await UserModel.create({
      name: parsed.data.name,
      email,
      passwordHash: hashPassword(parsed.data.password),
      roleTitle: parsed.data.roleTitle || "Team Member",
      avatarColor,
    });

    const token = signSessionToken({
      userId: userDoc._id.toString(),
      email: userDoc.email,
    });

    const response = NextResponse.json(
      { user: serializeUser(userDoc) },
      { status: 201 }
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create account.";
    return jsonError(message, 500);
  }
}
