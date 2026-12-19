import { redirect } from "next/navigation";
import { LoginClient } from "@/components/LoginClient";
import { getCurrentUser } from "@/lib/current-user";
import { DEMO_USERS, ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  await ensureSeedData();
  const user = await getCurrentUser();
  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith("/") ? params.next : "/";

  if (user) {
    redirect(nextPath);
  }

  return <LoginClient demoUsers={DEMO_USERS} redirectTo={nextPath} />;
}
