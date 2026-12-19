import { redirect } from "next/navigation";
import { DatabaseConfigNotice } from "@/components/DatabaseConfigNotice";
import { LoginClient } from "@/components/LoginClient";
import { getCurrentUser } from "@/lib/current-user";
import { DEMO_USERS, ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  try {
    await ensureSeedData();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to connect to MongoDB.";
    return <DatabaseConfigNotice message={message} />;
  }

  const user = await getCurrentUser();
  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith("/") ? params.next : "/";

  if (user) {
    redirect(nextPath);
  }

  return <LoginClient demoUsers={DEMO_USERS} redirectTo={nextPath} />;
}
