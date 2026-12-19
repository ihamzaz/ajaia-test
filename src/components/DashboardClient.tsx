"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  FileUp,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
  Users,
} from "lucide-react";
import { ImportFileModal } from "@/components/ImportFileModal";
import { ShareModal } from "@/components/ShareModal";
import { UserMenu } from "@/components/UserMenu";
import { formatRelativeTime, getInitials } from "@/lib/format";
import type { DocumentListItemDTO, UserSummary } from "@/types/docs";

interface DashboardClientProps {
  initialDocuments: DocumentListItemDTO[];
  currentUser: UserSummary;
}

type TabFilter = "all" | "owned" | "shared";

export function DashboardClient({
  initialDocuments,
  currentUser,
}: DashboardClientProps) {
  const router = useRouter();
  const [documents, setDocuments] =
    useState<DocumentListItemDTO[]>(initialDocuments);
  const [filter, setFilter] = useState<TabFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<DocumentListItemDTO | null>(
    null
  );
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const ownedCount = documents.filter((d) => d.isOwner).length;
  const sharedCount = documents.filter((d) => !d.isOwner).length;

  const visibleDocuments = documents.filter((doc) => {
    if (filter === "owned" && !doc.isOwner) return false;
    if (filter === "shared" && doc.isOwner) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.snippet.toLowerCase().includes(q) ||
        doc.owner.name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleCreateDocument() {
    setCreating(true);
    setBannerError(null);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled document" }),
      });
      const data = (await res.json()) as {
        document?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.document) {
        setBannerError(data.error ?? "Failed to create document.");
        return;
      }
      router.push(`/docs/${data.document.id}`);
    } catch {
      setBannerError("Network error while creating document.");
    } finally {
      setCreating(false);
    }
  }

  async function handleRenameSave(docId: string) {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenamingId(null);
      return;
    }

    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      const data = (await res.json()) as {
        document?: DocumentListItemDTO;
        error?: string;
      };
      if (!res.ok || !data.document) {
        setBannerError(data.error ?? "Could not rename document.");
        return;
      }
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? data.document! : d))
      );
    } catch {
      setBannerError("Network error while renaming document.");
    } finally {
      setRenamingId(null);
    }
  }

  async function handleDelete(doc: DocumentListItemDTO) {
    const confirmed = window.confirm(
      `Delete "${doc.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(doc.id);
    setBannerError(null);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBannerError(data.error ?? "Could not delete document.");
        return;
      }
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } catch {
      setBannerError("Network error while deleting document.");
    } finally {
      setDeletingId(null);
    }
  }

  function handleDocumentUpdated(updated: DocumentListItemDTO) {
    setDocuments((prev) =>
      prev.map((d) => (d.id === updated.id ? updated : d))
    );
    setShareTarget(updated);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <FileText className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Ajaia Docs
            </span>
          </Link>

          <div className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents by title, content, or owner…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
            >
              <FileUp className="h-3.5 w-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Import File</span>
            </button>

            <button
              type="button"
              disabled={creating}
              onClick={handleCreateDocument}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{creating ? "Creating…" : "New Doc"}</span>
            </button>

            <UserMenu user={currentUser} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        {/* Mobile search */}
        <div className="mb-4 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents…"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-800 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Heading + Filter Tabs */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Documents
            </h1>
            <p className="text-xs text-slate-500">
              Signed in as{" "}
              <span className="font-medium text-slate-700">
                {currentUser.name}
              </span>{" "}
              · Create, import (.txt, .md, .docx), and collaborate with your
              team.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            {(
              [
                { key: "all", label: "All", count: documents.length },
                { key: "owned", label: "Owned by me", count: ownedCount },
                { key: "shared", label: "Shared with me", count: sharedCount },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filter === tab.key
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}{" "}
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] ${
                    filter === tab.key
                      ? "bg-indigo-500 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {bannerError && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Document Cards */}
        {visibleDocuments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <FolderOpen className="mb-3 h-10 w-10 text-slate-300" />
            <h2 className="text-base font-semibold text-slate-900">
              {searchQuery
                ? "No matching documents"
                : filter === "shared"
                ? "No documents shared with you yet"
                : "No documents yet"}
            </h2>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {searchQuery
                ? "Try clearing your search query or switching tabs."
                : filter === "shared"
                ? "Switch to Maya or Alex via the top-right account menu to share a document with this account."
                : "Create a fresh blank document or import a .txt, .md, or .docx file."}
            </p>
            {!searchQuery && filter !== "shared" && (
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCreateDocument}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Document
                </button>
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FileUp className="h-3.5 w-3.5" />
                  Import File
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDocuments.map((doc) => {
              const canEdit = doc.isOwner || doc.accessRole === "editor";
              const isRenaming = renamingId === doc.id;

              return (
                <div
                  key={doc.id}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-indigo-200 hover:shadow-md"
                >
                  <div>
                    {/* Ownership & Role Badges */}
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      {doc.isOwner ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          Owner
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700">
                          <Users className="h-3 w-3" />
                          Shared by {doc.owner.name}
                        </span>
                      )}

                      <div className="flex items-center gap-1.5">
                        {!doc.isOwner && (
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              doc.accessRole === "editor"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {doc.accessRole === "editor"
                              ? "Editor"
                              : "View only"}
                          </span>
                        )}
                        {doc.sourceFile && (
                          <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-700 uppercase">
                            .{doc.sourceFile.fileType}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Title (inline rename or link) */}
                    {isRenaming ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleRenameSave(doc.id);
                        }}
                        className="mb-2"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onBlur={() => handleRenameSave(doc.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                          className="w-full rounded-lg border border-indigo-400 px-2.5 py-1 text-sm font-semibold text-slate-900 outline-none ring-2 ring-indigo-500/20"
                        />
                      </form>
                    ) : (
                      <Link
                        href={`/docs/${doc.id}`}
                        className="mb-1.5 block text-base font-semibold text-slate-900 transition group-hover:text-indigo-600"
                      >
                        <span className="line-clamp-1">{doc.title}</span>
                      </Link>
                    )}

                    <Link href={`/docs/${doc.id}`} className="block">
                      <p className="line-clamp-3 min-h-[3.6rem] text-xs leading-relaxed text-slate-500">
                        {doc.snippet}
                      </p>
                    </Link>
                  </div>

                  {/* Card Footer */}
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2">
                      {/* Collaborator avatars */}
                      <div className="flex -space-x-1.5">
                        <span
                          title={`Owner: ${doc.owner.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white ring-2 ring-white"
                          style={{ backgroundColor: doc.owner.avatarColor }}
                        >
                          {getInitials(doc.owner.name)}
                        </span>
                        {doc.sharedWith.slice(0, 2).map((c) => (
                          <span
                            key={c.userId}
                            title={`${c.name} (${c.role})`}
                            className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white ring-2 ring-white"
                            style={{ backgroundColor: c.avatarColor }}
                          >
                            {getInitials(c.name)}
                          </span>
                        ))}
                        {doc.sharedWith.length > 2 && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-700 ring-2 ring-white">
                            +{doc.sharedWith.length - 2}
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(doc.updatedAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(doc.id);
                            setRenameValue(doc.title);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                          title="Rename document"
                          aria-label={`Rename ${doc.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShareTarget(doc)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                        title="Share & permissions"
                        aria-label={`Share ${doc.title}`}
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                      {doc.isOwner && (
                        <button
                          type="button"
                          disabled={deletingId === doc.id}
                          onClick={() => handleDelete(doc)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          title="Delete document"
                          aria-label={`Delete ${doc.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <ImportFileModal open={importOpen} onClose={() => setImportOpen(false)} />

      <ShareModal
        open={shareTarget !== null}
        document={shareTarget}
        onClose={() => setShareTarget(null)}
        onUpdated={handleDocumentUpdated}
      />
    </div>
  );
}
