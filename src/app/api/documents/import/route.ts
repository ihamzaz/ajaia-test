import { NextResponse } from "next/server";
import { jsonError, requireAuthenticatedUser } from "@/lib/api-utils";
import { connectToDatabase } from "@/lib/db";
import { findPopulatedDocumentById } from "@/lib/document-queries";
import { FileImportError, parseImportedFile } from "@/lib/file-import";
import { serializeDocumentDetail } from "@/lib/serializer";
import { DocumentModel } from "@/models/Document";

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.errorResponse) return auth.errorResponse;

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonError("Please attach a .txt, .md, or .docx file to import.", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const parsed = await parseImportedFile(buffer, file.name);

    await connectToDatabase();

    const created = await DocumentModel.create({
      title: parsed.title,
      contentHtml: parsed.contentHtml,
      contentText: parsed.contentText,
      ownerId: auth.user.id,
      sharedWith: [],
      sourceFile: {
        originalName: file.name,
        fileType: parsed.fileType,
      },
      lastEditedBy: auth.user.id,
      lastEditedByName: auth.user.name,
      revision: 1,
    });

    const populated = await findPopulatedDocumentById(created._id.toString());
    if (!populated) {
      return jsonError("Imported document could not be reloaded.", 500);
    }

    return NextResponse.json(
      { document: serializeDocumentDetail(populated, auth.user.id) },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof FileImportError) {
      return jsonError(error.message, error.status);
    }
    const message =
      error instanceof Error ? error.message : "Failed to import file.";
    return jsonError(message, 500);
  }
}
