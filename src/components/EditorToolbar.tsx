"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Underline,
  Undo2,
} from "lucide-react";

interface EditorToolbarProps {
  editor: Editor | null;
  disabled: boolean;
}

export function EditorToolbar({ editor, disabled }: EditorToolbarProps) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  if (!editor) return null;

  function openLinkEditor() {
    if (!editor) return;
    const currentHref = editor.getAttributes("link").href as string | undefined;
    setLinkUrl(currentHref ?? "https://");
    setLinkOpen(true);
  }

  function applyLink() {
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
    } else {
      const normalized =
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("mailto:")
          ? trimmed
          : `https://${trimmed}`;
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: normalized })
        .run();
    }
    setLinkOpen(false);
  }

  const btnBase =
    "inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40";
  const btnActive = "bg-indigo-50 text-indigo-700 hover:bg-indigo-100";

  return (
    <div className="sticky top-[57px] z-20 border-b border-slate-200 bg-white/95 px-3 py-2 backdrop-blur-xs">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-1">
        {/* Undo / Redo */}
        <button
          type="button"
          disabled={disabled || !editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
          className={btnBase}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled || !editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
          className={btnBase}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div className="mx-1 h-5 w-px bg-slate-200" />

        {/* Text Size / Headings */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => editor.chain().focus().setParagraph().run()}
          className={`${btnBase} ${
            editor.isActive("paragraph") ? btnActive : ""
          }`}
          title="Normal text"
          aria-label="Normal text"
        >
          <Pilcrow className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
          className={`${btnBase} ${
            editor.isActive("heading", { level: 1 }) ? btnActive : ""
          }`}
          title="Heading 1"
          aria-label="Heading 1"
        >
          <Heading1 className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={`${btnBase} ${
            editor.isActive("heading", { level: 2 }) ? btnActive : ""
          }`}
          title="Heading 2"
          aria-label="Heading 2"
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          className={`${btnBase} ${
            editor.isActive("heading", { level: 3 }) ? btnActive : ""
          }`}
          title="Heading 3"
          aria-label="Heading 3"
        >
          <Heading3 className="h-4 w-4" />
        </button>

        <div className="mx-1 h-5 w-px bg-slate-200" />

        {/* Inline formatting */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`${btnBase} ${editor.isActive("bold") ? btnActive : ""}`}
          title="Bold (Ctrl+B)"
          aria-label="Bold"
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`${btnBase} ${editor.isActive("italic") ? btnActive : ""}`}
          title="Italic (Ctrl+I)"
          aria-label="Italic"
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`${btnBase} ${
            editor.isActive("underline") ? btnActive : ""
          }`}
          title="Underline (Ctrl+U)"
          aria-label="Underline"
        >
          <Underline className="h-4 w-4" />
        </button>

        <div className="mx-1 h-5 w-px bg-slate-200" />

        {/* Lists */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`${btnBase} ${
            editor.isActive("bulletList") ? btnActive : ""
          }`}
          title="Bulleted list"
          aria-label="Bulleted list"
        >
          <List className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`${btnBase} ${
            editor.isActive("orderedList") ? btnActive : ""
          }`}
          title="Numbered list"
          aria-label="Numbered list"
        >
          <ListOrdered className="h-4 w-4" />
        </button>

        <div className="mx-1 h-5 w-px bg-slate-200" />

        {/* Quote, Code, Link, Clear */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`${btnBase} ${
            editor.isActive("blockquote") ? btnActive : ""
          }`}
          title="Blockquote"
          aria-label="Blockquote"
        >
          <Quote className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={`${btnBase} ${editor.isActive("code") ? btnActive : ""}`}
          title="Inline code"
          aria-label="Inline code"
        >
          <Code className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={openLinkEditor}
          className={`${btnBase} ${editor.isActive("link") ? btnActive : ""}`}
          title="Insert / edit link"
          aria-label="Insert link"
        >
          <Link2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
          }
          className={btnBase}
          title="Clear formatting"
          aria-label="Clear formatting"
        >
          <RemoveFormatting className="h-4 w-4" />
        </button>
      </div>

      {linkOpen && !disabled && (
        <div className="mx-auto mt-2 flex max-w-4xl items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
          <input
            type="url"
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
              if (e.key === "Escape") setLinkOpen(false);
            }}
            placeholder="https://example.com"
            className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={applyLink}
            className="rounded bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => {
              editor.chain().focus().unsetLink().run();
              setLinkOpen(false);
            }}
            className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
          >
            Remove
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-200"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
