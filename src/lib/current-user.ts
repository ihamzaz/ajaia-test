import { connectToDatabase } from "@/lib/db";
import { getSessionFromCookies } from "@/lib/auth";
import { serializeUser } from "@/lib/serializer";
import { UserModel } from "@/models/User";
import type { UserSummary } from "@/types/docs";

export async function getCurrentUser(): Promise<UserSummary | null> {
  const session = await getSessionFromCookies();
  if (!session) return null;

  await connectToDatabase();
  const user = await UserModel.findById(session.userId).lean();
  if (!user) return null;

  return serializeUser(user);
}
