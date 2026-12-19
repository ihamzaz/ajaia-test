import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { jsonError } from "@/lib/api-utils";
import { connectToDatabase } from "@/lib/db";
import { DEMO_USERS, ensureSeedData } from "@/lib/seed";
import { serializeUser } from "@/lib/serializer";
import { UserModel } from "@/models/User";

const loginSchema = z.union([
  z.object({
    demoEmail: z.string().email(),
  }),
  z.object({
    email: z.string().email("Please enter a valid email address."),
    password: z.string().min(1, "Password is required."),
  }),
]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid login payload.",
        400
      );
    }

    await connectToDatabase();
    await ensureSeedData();

    let userDoc;
    if ("demoEmail" in parsed.data) {
      const normalizedDemo = parsed.data.demoEmail.toLowerCase().trim();
      const isAllowedDemo = DEMO_USERS.some((d) => d.email === normalizedDemo);
      if (!isAllowedDemo) {
        return jsonError("Unknown demo account.", 400);
      }
      userDoc = await UserModel.findOne({ email: normalizedDemo });
    } else {
      const email = parsed.data.email.toLowerCase().trim();
      userDoc = await UserModel.findOne({ email });
      if (
        !userDoc ||
        !verifyPassword(parsed.data.password, userDoc.passwordHash)
      ) {
        return jsonError("Invalid email or password.", 401);
      }
    }

    if (!userDoc) {
      return jsonError("Account not found.", 404);
    }

    const token = signSessionToken({
      userId: userDoc._id.toString(),
      email: userDoc.email,
    });

    const response = NextResponse.json({ user: serializeUser(userDoc) });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to sign in.";
    return jsonError(message, 500);
  }
}
