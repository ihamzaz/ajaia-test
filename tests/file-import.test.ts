import { describe, expect, it } from "vitest";
import {
  FileImportError,
  IMPORT_MAX_BYTES,
  deriveTitleFromFilename,
  parseImportedFile,
} from "@/lib/file-import";
import { extractPlainText, sanitizeDocumentHtml } from "@/lib/sanitize";

describe("File import & HTML sanitization", () => {
  it("derives readable titles from filenames", () => {
    expect(deriveTitleFromFilename("q3-roadmap_draft.md")).toBe(
      "q3 roadmap draft"
    );
    expect(deriveTitleFromFilename("meeting_notes.txt")).toBe("meeting notes");
  });

  it("parses .txt files safely and escapes HTML tags", async () => {
    const buffer = Buffer.from(
      "First line <script>alert(1)</script>\n\nSecond paragraph."
    );
    const result = await parseImportedFile(buffer, "notes.txt");

    expect(result.fileType).toBe("txt");
    expect(result.title).toBe("notes");
    expect(result.contentHtml).not.toContain("<script>");
    expect(result.contentHtml).toContain("&lt;script&gt;");
    expect(result.contentText).toContain("Second paragraph.");
  });

  it("parses .md files into structured rich-text HTML", async () => {
    const md = `# Sprint Plan\n\n- **Bold task**\n- *Italic item*\n\n[Docs](https://example.com)`;
    const result = await parseImportedFile(Buffer.from(md), "sprint-plan.md");

    expect(result.fileType).toBe("md");
    expect(result.contentHtml).toContain("<h1>Sprint Plan</h1>");
    expect(result.contentHtml).toContain("<strong>Bold task</strong>");
    expect(result.contentHtml).toContain("<em>Italic item</em>");
    expect(result.contentHtml).toContain('href="https://example.com"');
  });

  it("strips dangerous XSS vectors from HTML", () => {
    const dirty =
      '<h1 onclick="alert(1)">Title</h1><script>evil()</script><p><a href="javascript:alert(1)">Bad</a></p>';
    const clean = sanitizeDocumentHtml(dirty);

    expect(clean).toContain("<h1>Title</h1>");
    expect(clean).not.toContain("<script>");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
    expect(extractPlainText(clean)).toBe("Title Bad");
  });

  it("rejects unsupported import extensions, empty files, and oversized files", async () => {
    await expect(
      parseImportedFile(Buffer.from("hello"), "archive.zip")
    ).rejects.toThrow(FileImportError);

    await expect(
      parseImportedFile(Buffer.alloc(0), "empty.txt")
    ).rejects.toThrow("empty");

    await expect(
      parseImportedFile(Buffer.alloc(IMPORT_MAX_BYTES + 1, "a"), "big.txt")
    ).rejects.toThrow("5 MB");
  });
});
