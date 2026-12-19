"use client";

import { useState, useRef, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Upload, X, FileCode, AlertCircle } from "lucide-react";

interface ImportFileModalProps {
  open: boolean;
  onClose: () => void;
}

export function ImportFileModal({ open, onClose }: ImportFileModalProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleFileChoice(file: File | undefined) {
    setError(null);
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (
      !lower.endsWith(".txt") &&
      !lower.endsWith(".md") &&
      !lower.endsWith(".docx")
    ) {
      setError(
        "Unsupported file type. Please select a .txt, .md, or .docx file."
      );
      setSelectedFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("File exceeds the 5 MB import limit.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    handleFileChoice(event.dataTransfer.files[0]);
  }

  async function handleImport() {
    if (!selectedFile) return;
    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/documents/import", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        document?: { id: string };
        error?: string;
      };

      if (!res.ok || !data.document) {
        setError(data.error ?? "Failed to import document.");
        return;
      }

      setSelectedFile(null);
      onClose();
      router.push(`/docs/${data.document.id}`);
      router.refresh();
    } catch {
      setError("Network error during file import. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileUp className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="import-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                Import File as Editable Document
              </h2>
              <p className="text-xs text-slate-500">
                Supported formats: <strong>.txt</strong>, <strong>.md</strong>,{" "}
                <strong>.docx</strong> (max 5 MB)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
            isDragging
              ? "border-indigo-500 bg-indigo-50/70"
              : "border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-slate-50"
          }`}
        >
          <Upload className="mb-2.5 h-7 w-7 text-slate-400" />
          {selectedFile ? (
            <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-800 shadow-xs ring-1 ring-slate-200">
              <FileCode className="h-4 w-4 text-indigo-600" />
              <span className="max-w-[260px] truncate">
                {selectedFile.name}
              </span>
              <span className="text-xs text-slate-400">
                ({(selectedFile.size / 1024).toFixed(1)} KB)
              </span>
            </div>
          ) : (
            <>
              <p className="text-sm font-medium text-slate-700">
                Drop a file here, or{" "}
                <span className="text-indigo-600 underline">browse</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Headings, lists, bold, italic, and paragraphs are converted into
                rich text.
              </p>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.docx"
            className="hidden"
            onChange={(e) => handleFileChoice(e.target.files?.[0])}
          />
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedFile || uploading}
            onClick={handleImport}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Importing…" : "Import & Open Editor"}
          </button>
        </div>
      </div>
    </div>
  );
}
