import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, ArrowLeft } from "lucide-react";
import { DocumentEditorClient } from "@/components/DocumentEditorClient";
import { getCurrentUser } from "@/lib/current-user";
import { findPopulatedDocumentById } from "@/lib/document-queries";
import { canViewDocument } from "@/lib/permissions";
import { ensureSeedData } from "@/lib/seed";
import { serializeDocumentDetail } from "@/lib/serializer";

export const dynamic = "force-dynamic";

interface DocumentPageProps {
  params: Promise<{ id: string }>;
}

export default async function DocumentPage({ params }: DocumentPageProps) {
  await ensureSeedData();
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/docs/${id}`)}`);
  }

  const doc = await findPopulatedDocumentById(id);

  if (!doc) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">Document not found</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          This document may have been deleted or the link is invalid.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Documents
        </Link>
      </div>
    );
  }

  const hasAccess = canViewDocument(
    {
      ownerId: doc.ownerId._id,
      sharedWith: (doc.sharedWith ?? [])
        .filter((s) => Boolean(s.userId))
        .map((s) => ({
          userId:
            typeof s.userId === "object" && "_id" in s.userId!
              ? s.userId._id
              : (s.userId as { toString(): string }),
          role: s.role,
        })),
    },
    user.id
  );

  if (!hasAccess) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">
          You don&apos;t have access to this document
        </h1>
        <p className="mt-1.5 max-w-md text-sm text-slate-500">
          You are signed in as <strong>{user.email}</strong>. Ask{" "}
          <strong>{doc.ownerId.name}</strong> to share this document with your
          account, or switch demo accounts.
        </p>
        <div className="mt-5 flex items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Documents
          </Link>
        </div>
      </div>
    );
  }

  const serialized = serializeDocumentDetail(doc, user.id);

  return (
    <DocumentEditorClient
      initialDocument={serialized}
      currentUser={user}
    />
  );
}
