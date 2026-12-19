"use client";

import { useState, useEffect, type FormEvent } from "react";
import {
  Check,
  Copy,
  Lock,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { getInitials } from "@/lib/format";
import type { ShareRole } from "@/lib/permissions";
import type { DocumentListItemDTO, UserSummary } from "@/types/docs";

interface ShareModalProps {
  open: boolean;
  document: DocumentListItemDTO | null;
  onClose: () => void;
  onUpdated: (updatedDoc: DocumentListItemDTO) => void;
}

export function ShareModal({
  open,
  document,
  onClose,
  onUpdated,
}: ShareModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [teammates, setTeammates] = useState<UserSummary[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/users")
      .then((res) => (res.ok ? res.json() : { users: [] }))
      .then((data: { users?: UserSummary[] }) => {
        if (!cancelled) setTeammates(data.users ?? []);
      })
      .catch(() => {
        if (!cancelled) setTeammates([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open || !document) return null;

  const isOwner = document.isOwner;
  const availableTeammates = teammates.filter(
    (u) =>
      u.id !== document.owner.id &&
      !document.sharedWith.some((s) => s.userId === u.id)
  );

  async function handleShareSubmit(event: FormEvent) {
    event.preventDefault();
    if (!document) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/documents/${document.id}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = (await res.json()) as {
        document?: DocumentListItemDTO;
        error?: string;
      };
      if (!res.ok || !data.document) {
        setError(data.error ?? "Failed to share document.");
        return;
      }
      setEmail("");
      onUpdated(data.document);
    } catch {
      setError("Network error while sharing document.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(targetEmail: string, nextRole: ShareRole) {
    if (!document) return;
    setError(null);
    try {
      const res = await fetch(`/api/documents/${document.id}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, role: nextRole }),
      });
      const data = (await res.json()) as {
        document?: DocumentListItemDTO;
        error?: string;
      };
      if (!res.ok || !data.document) {
        setError(data.error ?? "Failed to update role.");
        return;
      }
      onUpdated(data.document);
    } catch {
      setError("Network error while updating role.");
    }
  }

  async function handleRevoke(userId: string) {
    if (!document) return;
    setError(null);
    setRemovingId(userId);
    try {
      const res = await fetch(
        `/api/documents/${document.id}/share?userId=${encodeURIComponent(userId)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as {
        document?: DocumentListItemDTO;
        error?: string;
      };
      if (!res.ok || !data.document) {
        setError(data.error ?? "Failed to remove collaborator.");
        return;
      }
      onUpdated(data.document);
    } catch {
      setError("Network error while removing collaborator.");
    } finally {
      setRemovingId(null);
    }
  }

  async function handleCopyLink() {
    if (!document) return;
    const shareUrl = `${window.location.origin}/docs/${document.id}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="share-modal-title"
                className="max-w-[330px] truncate text-base font-semibold text-slate-900"
              >
                Share &ldquo;{document.title}&rdquo;
              </h2>
              <p className="text-xs text-slate-500">
                Grant teammates Editor or Viewer access
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close share dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isOwner ? (
          <form onSubmit={handleShareSubmit} className="mb-4 space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@ajaia.demo"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as ShareRole)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
                aria-label="Access role"
              >
                <option value="editor">Can Edit</option>
                <option value="viewer">Can View</option>
              </select>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {submitting ? "Sharing…" : "Share"}
              </button>
            </div>

            {availableTeammates.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] font-medium text-slate-400">
                  Quick add:
                </span>
                {availableTeammates.slice(0, 4).map((mate) => (
                  <button
                    key={mate.id}
                    type="button"
                    onClick={() => setEmail(mate.email)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    + {mate.name}
                  </button>
                ))}
              </div>
            )}
          </form>
        ) : (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            Only the document owner ({document.owner.name}) can add or remove
            collaborators.
          </div>
        )}

        {error && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
          <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            People with access
          </p>

          {/* Owner */}
          <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                style={{ backgroundColor: document.owner.avatarColor }}
              >
                {getInitials(document.owner.name)}
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  {document.owner.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  {document.owner.email}
                </p>
              </div>
            </div>
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
              Owner
            </span>
          </div>

          {/* Shared collaborators */}
          {document.sharedWith.length === 0 ? (
            <p className="py-2 text-xs text-slate-400">
              Not shared with anyone yet.
            </p>
          ) : (
            document.sharedWith.map((collab) => (
              <div
                key={collab.userId}
                className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                    style={{ backgroundColor: collab.avatarColor }}
                  >
                    {getInitials(collab.name)}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      {collab.name}
                    </p>
                    <p className="text-[11px] text-slate-500">{collab.email}</p>
                  </div>
                </div>

                {isOwner ? (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={collab.role}
                      onChange={(e) =>
                        handleRoleChange(
                          collab.email,
                          e.target.value as ShareRole
                        )
                      }
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                      aria-label={`Role for ${collab.name}`}
                    >
                      <option value="editor">Editor</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <button
                      type="button"
                      disabled={removingId === collab.userId}
                      onClick={() => handleRevoke(collab.userId)}
                      className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      title="Remove access"
                      aria-label={`Remove ${collab.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 capitalize">
                    {collab.role}
                  </span>
                )}
              </div>
            ))
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Link Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Document Link
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
