import { NextResponse } from "next/server";
import { z } from "zod";
import {
  isValidObjectId,
  jsonError,
  requireAuthenticatedUser,
} from "@/lib/api-utils";
import { connectToDatabase } from "@/lib/db";
import { findPopulatedDocumentById } from "@/lib/document-queries";
import { canManageSharing } from "@/lib/permissions";
import { serializeDocumentDetail } from "@/lib/serializer";
import { DocumentModel } from "@/models/Document";
import { UserModel } from "@/models/User";

const shareSchema = z.object({
  email: z.string().trim().email("Please enter a valid user email."),
  role: z.enum(["editor", "viewer"]).default("editor"),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid document ID.", 400);
    }

    const body = await request.json();
    const parsed = shareSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid sharing payload.",
        400
      );
    }

    await connectToDatabase();

    const doc = await DocumentModel.findById(id);
    if (!doc) {
      return jsonError("Document not found.", 404);
    }

    if (!canManageSharing(doc, auth.user.id)) {
      return jsonError(
        "Only the document owner can manage sharing permissions.",
        403
      );
    }

    const targetEmail = parsed.data.email.toLowerCase();
    if (targetEmail === auth.user.email.toLowerCase()) {
      return jsonError("You already own this document.", 400);
    }

    const targetUser = await UserModel.findOne({ email: targetEmail }).lean();
    if (!targetUser) {
      return jsonError(
        `No user found with email "${targetEmail}". Ask them to sign up first or choose a demo teammate.`,
        404
      );
    }

    const targetUserId = targetUser._id.toString();
    const existingIndex = doc.sharedWith.findIndex(
      (entry) => entry.userId.toString() === targetUserId
    );

    if (existingIndex >= 0) {
      doc.sharedWith[existingIndex].role = parsed.data.role;
      doc.sharedWith[existingIndex].sharedAt = new Date();
    } else {
      doc.sharedWith.push({
        userId: targetUser._id,
        role: parsed.data.role,
        sharedAt: new Date(),
      });
    }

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
      error instanceof Error ? error.message : "Failed to update sharing.";
    return jsonError(message, 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid document ID.", 400);
    }

    const { searchParams } = new URL(request.url);
    let targetUserId = searchParams.get("userId") ?? "";

    if (!targetUserId) {
      try {
        const body = (await request.json()) as { userId?: string };
        targetUserId = body.userId ?? "";
      } catch {
        targetUserId = "";
      }
    }

    if (!isValidObjectId(targetUserId)) {
      return jsonError("Valid target userId is required.", 400);
    }

    await connectToDatabase();

    const doc = await DocumentModel.findById(id);
    if (!doc) {
      return jsonError("Document not found.", 404);
    }

    if (!canManageSharing(doc, auth.user.id)) {
      return jsonError(
        "Only the document owner can remove collaborators.",
        403
      );
    }

    doc.sharedWith.pull({ userId: targetUserId });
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
      error instanceof Error ? error.message : "Failed to revoke access.";
    return jsonError(message, 500);
  }
}
