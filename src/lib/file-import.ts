import path from "node:path";
import mammoth from "mammoth";
import { marked } from "marked";
import { extractPlainText, sanitizeDocumentHtml } from "./sanitize";

export const IMPORT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const IMPORT_ALLOWED_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export type SupportedImportExtension = "txt" | "md" | "docx";

export interface ParsedImportedFile {
  title: string;
  contentHtml: string;
  contentText: string;
  fileType: SupportedImportExtension;
}

export class FileImportError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "FileImportError";
    this.status = status;
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function deriveTitleFromFilename(filename: string): string {
  const base = path.basename(filename, path.extname(filename)).trim();
  if (!base) return "Imported Document";
  const normalized = base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return normalized.slice(0, 160) || "Imported Document";
}

export function getExtension(filename: string): string {
  return path.extname(filename).toLowerCase();
}

export async function parseImportedFile(
  buffer: Buffer,
  filename: string
): Promise<ParsedImportedFile> {
  if (!filename) {
    throw new FileImportError("A file name is required.", 400);
  }
  if (buffer.length === 0) {
    throw new FileImportError("Uploaded file is empty.", 400);
  }
  if (buffer.length > IMPORT_MAX_BYTES) {
    throw new FileImportError(
      "File exceeds the 5 MB import size limit.",
      400
    );
  }

  const ext = getExtension(filename);
  if (
    !IMPORT_ALLOWED_EXTENSIONS.includes(
      ext as (typeof IMPORT_ALLOWED_EXTENSIONS)[number]
    )
  ) {
    throw new FileImportError(
      `Unsupported file type "${ext || "unknown"}". Only .txt, .md, and .docx files can be imported as editable documents.`,
      400
    );
  }

  const title = deriveTitleFromFilename(filename);
  let rawHtml = "";
  let fileType: SupportedImportExtension;

  if (ext === ".txt") {
    fileType = "txt";
    const text = buffer.toString("utf8").replace(/\r\n/g, "\n").trim();
    if (!text) {
      rawHtml = "<p></p>";
    } else {
      const paragraphs = text.split(/\n{2,}/);
      rawHtml = paragraphs
        .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br />")}</p>`)
        .join("");
    }
  } else if (ext === ".md") {
    fileType = "md";
    const markdown = buffer.toString("utf8");
    rawHtml = await marked.parse(markdown, {
      gfm: true,
      breaks: true,
    });
  } else {
    fileType = "docx";
    try {
      const result = await mammoth.convertToHtml({ buffer });
      rawHtml = result.value || "<p></p>";
    } catch {
      throw new FileImportError(
        "Could not parse .docx file. Please verify it is a valid Word document.",
        400
      );
    }
  }

  const contentHtml = sanitizeDocumentHtml(rawHtml);
  const contentText = extractPlainText(contentHtml);

  return {
    title,
    contentHtml,
    contentText,
    fileType,
  };
}
