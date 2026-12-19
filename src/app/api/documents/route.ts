import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireAuthenticatedUser } from "@/lib/api-utils";
import { connectToDatabase } from "@/lib/db";
import {
  findPopulatedDocumentById,
  findUserDocuments,
} from "@/lib/document-queries";
import { extractPlainText, sanitizeDocumentHtml } from "@/lib/sanitize";
import {
  serializeDocumentDetail,
  serializeDocumentListItem,
} from "@/lib/serializer";
import { DocumentModel } from "@/models/Document";

const createDocumentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Document title cannot be empty.")
    .max(180, "Title must be 180 characters or fewer.")
    .optional(),
  contentHtml: z.string().max(500_000).optional(),
});

export async function GET(request: Request) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.errorResponse) return auth.errorResponse;

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const filterParam = searchParams.get("filter");
    const filter =
      filterParam === "owned" || filterParam === "shared"
        ? filterParam
        : "all";
    const query = searchParams.get("q") ?? "";

    const docs = await findUserDocuments(auth.user.id, filter, query);
    return NextResponse.json({
      documents: docs.map((d) => serializeDocumentListItem(d, auth.user.id)),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load documents.";
    return jsonError(message, 500);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.errorResponse) return auth.errorResponse;

    let rawBody: unknown = {};
    try {
      rawBody = await request.json();
    } catch {
      rawBody = {};
    }

    const parsed = createDocumentSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid document payload.",
        400
      );
    }

    await connectToDatabase();

    const contentHtml = sanitizeDocumentHtml(
      parsed.data.contentHtml ?? "<p></p>"
    );
    const contentText = extractPlainText(contentHtml);

    const created = await DocumentModel.create({
      title: parsed.data.title || "Untitled document",
      contentHtml,
      contentText,
      ownerId: auth.user.id,
      sharedWith: [],
      lastEditedBy: auth.user.id,
      lastEditedByName: auth.user.name,
      revision: 1,
    });

    const populated = await findPopulatedDocumentById(created._id.toString());
    if (!populated) {
      return jsonError("Document created but could not be loaded.", 500);
    }

    return NextResponse.json(
      { document: serializeDocumentDetail(populated, auth.user.id) },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create document.";
    return jsonError(message, 500);
  }
}
