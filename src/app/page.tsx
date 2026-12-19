import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import { DatabaseConfigNotice } from "@/components/DatabaseConfigNotice";
import { getCurrentUser } from "@/lib/current-user";
import { findUserDocuments } from "@/lib/document-queries";
import { ensureSeedData } from "@/lib/seed";
import { serializeDocumentListItem } from "@/lib/serializer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  try {
    await ensureSeedData();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to connect to MongoDB.";
    return <DatabaseConfigNotice message={message} />;
  }

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const docs = await findUserDocuments(user.id, "all", "");
  const serialized = docs.map((doc) => serializeDocumentListItem(doc, user.id));

  return <DashboardClient initialDocuments={serialized} currentUser={user} />;
}
