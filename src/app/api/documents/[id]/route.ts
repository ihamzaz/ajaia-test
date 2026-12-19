import { NextResponse } from "next/server";
import { z } from "zod";
import {
  isValidObjectId,
  jsonError,
  requireAuthenticatedUser,
} from "@/lib/api-utils";
import { connectToDatabase } from "@/lib/db";
import { findPopulatedDocumentById } from "@/lib/document-queries";
import {
  canDeleteDocument,
  canEditDocument,
  canViewDocument,
} from "@/lib/permissions";
import { extractPlainText, sanitizeDocumentHtml } from "@/lib/sanitize";
import { serializeDocumentDetail } from "@/lib/serializer";
import { DocumentModel } from "@/models/Document";

const updateDocumentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Document title cannot be empty.")
      .max(180, "Title must be 180 characters or fewer.")
      .optional(),
    contentHtml: z.string().max(1_000_000).optional(),
  })
  .refine(
    (data) => data.title !== undefined || data.contentHtml !== undefined,
    { message: "Provide at least a title or contentHtml to update." }
  );

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid document ID.", 400);
    }

    await connectToDatabase();
    const doc = await findPopulatedDocumentById(id);
    if (!doc) {
      return jsonError("Document not found.", 404);
    }

    if (
      !canViewDocument(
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
        auth.user.id
      )
    ) {
      return jsonError("You do not have permission to view this document.", 403);
    }

    return NextResponse.json({
      document: serializeDocumentDetail(doc, auth.user.id),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch document.";
    return jsonError(message, 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid document ID.", 400);
    }

    const body = await request.json();
    const parsed = updateDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid update payload.",
        400
      );
    }

    await connectToDatabase();
    const doc = await DocumentModel.findById(id);
    if (!doc) {
      return jsonError("Document not found.", 404);
    }

    if (!canEditDocument(doc, auth.user.id)) {
      return jsonError(
        "You have view-only access to this document and cannot edit it.",
        403
      );
    }

    if (parsed.data.title !== undefined) {
      doc.title = parsed.data.title;
    }
    if (parsed.data.contentHtml !== undefined) {
      const cleanHtml = sanitizeDocumentHtml(parsed.data.contentHtml);
      doc.contentHtml = cleanHtml;
      doc.contentText = extractPlainText(cleanHtml);
    }

    doc.lastEditedBy = auth.user.id as unknown as typeof doc.lastEditedBy;
    doc.lastEditedByName = auth.user.name;
    doc.revision = (doc.revision ?? 1) + 1;

    await doc.save();

    const populated = await findPopulatedDocumentById(id);
    if (!populated) {
      return jsonError("Updated document could not be reloaded.", 500);
    }

    return NextResponse.json({
      document: serializeDocumentDetail(populated, auth.user.id),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save document.";
    return jsonError(message, 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid document ID.", 400);
    }

    await connectToDatabase();
    const doc = await DocumentModel.findById(id);
    if (!doc) {
      return jsonError("Document not found.", 404);
    }

    if (!canDeleteDocument(doc, auth.user.id)) {
      return jsonError(
        "Only the document owner can delete this document.",
        403
      );
    }

    await doc.deleteOne();

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete document.";
    return jsonError(message, 500);
  }
}
