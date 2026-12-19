"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { EditorContent, useEditor } from "@tiptap/react";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Download,
  Eye,
  Loader2,
  Save,
  Share2,
} from "lucide-react";
import { EditorToolbar } from "@/components/EditorToolbar";
import { ShareModal } from "@/components/ShareModal";
import { UserMenu } from "@/components/UserMenu";
import { htmlToSimpleMarkdown } from "@/lib/format";
import type { DocumentDetailDTO, UserSummary } from "@/types/docs";

interface DocumentEditorClientProps {
  initialDocument: DocumentDetailDTO;
  currentUser: UserSummary;
}

type SaveState = "saved" | "unsaved" | "saving" | "error";

export function DocumentEditorClient({
  initialDocument,
  currentUser,
}: DocumentEditorClientProps) {
  const [doc, setDoc] = useState<DocumentDetailDTO>(initialDocument);
  const [title, setTitle] = useState(initialDocument.title);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [wordCount, setWordCount] = useState(() =>
    countWords(initialDocument.contentText)
  );
  const [charCount, setCharCount] = useState(
    initialDocument.contentText.length
  );

  const canEdit = doc.isOwner || doc.accessRole === "editor";
  const latestTitleRef = useRef(title);
  const latestHtmlRef = useRef(initialDocument.contentHtml);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    latestTitleRef.current = title;
  }, [title]);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const persistChanges = useCallback(
    async (nextTitle?: string, nextHtml?: string) => {
      if (!canEdit) return;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      const payloadTitle = (nextTitle ?? latestTitleRef.current).trim();
      const payloadHtml = nextHtml ?? latestHtmlRef.current;

      if (!payloadTitle) {
        setSaveState("error");
        setSaveError("Document title cannot be empty.");
        return;
      }

      setSaveState("saving");
      setSaveError(null);

      try {
        const res = await fetch(`/api/documents/${doc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: payloadTitle,
            contentHtml: payloadHtml,
          }),
        });
        const data = (await res.json()) as {
          document?: DocumentDetailDTO;
          error?: string;
        };

        if (!res.ok || !data.document) {
          if (isMountedRef.current) {
            setSaveState("error");
            setSaveError(data.error ?? "Failed to save changes.");
          }
          return;
        }

        if (isMountedRef.current) {
          setDoc(data.document);
          setSaveState("saved");
        }
      } catch {
        if (isMountedRef.current) {
          setSaveState("error");
          setSaveError("Network error while saving. Retry when ready.");
        }
      }
    },
    [canEdit, doc.id]
  );

  const scheduleAutoSave = useCallback(() => {
    if (!canEdit) return;
    setSaveState("unsaved");
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      void persistChanges();
    }, 1000);
  }, [canEdit, persistChanges]);

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
        },
      }),
      Placeholder.configure({
        placeholder:
          "Start writing your document… Try # for headings, - for bullets, or use the toolbar above.",
      }),
    ],
    []
  );

  const editor = useEditor({
    extensions,
    content: initialDocument.contentHtml,
    editable: canEdit,
    immediatelyRender: false,
    onUpdate: ({ editor: instance }) => {
      const html = instance.getHTML();
      const plain = instance.getText();
      latestHtmlRef.current = html;
      setWordCount(countWords(plain));
      setCharCount(plain.length);
      scheduleAutoSave();
    },
  });

  // Ctrl+S / Cmd+S manual save shortcut
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (canEdit) {
          void persistChanges();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canEdit, persistChanges]);

  function handleTitleBlur() {
    if (!canEdit) return;
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(doc.title);
      return;
    }
    if (trimmed !== doc.title) {
      void persistChanges(trimmed, latestHtmlRef.current);
    }
  }

  function handleExportMarkdown() {
    const markdown = htmlToSimpleMarkdown(title || doc.title, latestHtmlRef.current);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement("a");
    link.href = url;
    const safeFile = (title || "document")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    link.download = `${safeFile || "document"}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-slate-100/70">
      {/* Editor Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="Back to documents"
              aria-label="Back to documents"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {canEdit ? (
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      scheduleAutoSave();
                    }}
                    onBlur={handleTitleBlur}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.currentTarget.blur();
                      }
                    }}
                    aria-label="Document title"
                    className="w-full max-w-md truncate rounded-md border border-transparent px-1.5 py-0.5 text-sm font-semibold text-slate-900 outline-none transition hover:border-slate-200 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 sm:text-base"
                  />
                ) : (
                  <h1 className="truncate px-1 text-sm font-semibold text-slate-900 sm:text-base">
                    {doc.title}
                  </h1>
                )}

                <span
                  className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold sm:inline-flex ${
                    doc.isOwner
                      ? "bg-indigo-50 text-indigo-700"
                      : doc.accessRole === "editor"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {doc.isOwner
                    ? "Owner"
                    : doc.accessRole === "editor"
                    ? "Shared · Editor"
                    : "Shared · View only"}
                </span>
              </div>
            </div>
          </div>

          {/* Save Status & Actions */}
          <div className="flex items-center gap-2">
            {canEdit && (
              <div className="hidden items-center gap-1.5 text-xs sm:flex">
                {saveState === "saving" && (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving…
                  </span>
                )}
                {saveState === "saved" && (
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Saved
                  </span>
                )}
                {saveState === "unsaved" && (
                  <span className="inline-flex items-center gap-1 text-amber-600">
                    <Cloud className="h-3.5 w-3.5" />
                    Unsaved changes
                  </span>
                )}
                {saveState === "error" && (
                  <button
                    type="button"
                    onClick={() => void persistChanges()}
                    className="inline-flex items-center gap-1 text-rose-600 underline"
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    Retry save
                  </button>
                )}
              </div>
            )}

            {canEdit && (
              <button
                type="button"
                onClick={() => void persistChanges()}
                disabled={saveState === "saving"}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                title="Save now (Ctrl+S)"
              >
                <Save className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Save</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportMarkdown}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
              title="Export as Markdown (.md)"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Export .md</span>
            </button>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share</span>
            </button>

            <UserMenu user={currentUser} />
          </div>
        </div>
      </header>

      {/* Toolbar or Read-Only Banner */}
      {canEdit ? (
        <EditorToolbar editor={editor} disabled={!canEdit} />
      ) : (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-800">
          <Eye className="mr-1.5 inline h-3.5 w-3.5" />
          You have <strong>view-only</strong> access to this document (owned by{" "}
          {doc.owner.name}). Ask the owner for Editor access to make changes.
        </div>
      )}

      {saveError && (
        <div className="mx-auto mt-3 max-w-3xl px-4">
          <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            <span>{saveError}</span>
            <button
              type="button"
              onClick={() => void persistChanges()}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Document Page Canvas */}
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mx-auto min-h-[680px] max-w-3xl rounded-2xl border border-slate-200/90 bg-white px-7 py-10 shadow-sm sm:px-14 sm:py-12">
          <EditorContent editor={editor} />
        </div>

        {/* Footer Word & Character Metadata */}
        <div className="mx-auto mt-4 flex max-w-3xl items-center justify-between px-2 text-xs text-slate-400">
          <span>
            {wordCount} {wordCount === 1 ? "word" : "words"} · {charCount}{" "}
            characters
          </span>
          <span>
            v{doc.revision} · Last edited by {doc.lastEditedByName}
          </span>
        </div>
      </main>

      <ShareModal
        open={shareOpen}
        document={doc}
        onClose={() => setShareOpen(false)}
        onUpdated={(updatedListDto) =>
          setDoc((prev) => ({ ...prev, ...updatedListDto }))
        }
      />
    </div>
  );
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
