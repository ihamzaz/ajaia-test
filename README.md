# Ajaia Docs — Lightweight Collaborative Document Workspace

A focused, full-stack collaborative document editor built with **Next.js (App Router)**, **TypeScript**, **TipTap**, and **MongoDB (Mongoose)**.

---

## What Is Included

### 1. Document Creation & Rich-Text Editing
- Create new blank documents from the dashboard (`+ New Doc`).
- Rename documents inline on the dashboard or directly in the editor header.
- Rich-text editing powered by **TipTap (ProseMirror)** supporting:
  - **Bold**, *Italic*, <u>Underline</u>
  - Normal Paragraph, **H1**, **H2**, **H3** headings
  - Bulleted and numbered lists
  - Blockquotes, inline code, links, undo/redo, clear formatting
  - Live word & character count, plus **Export to Markdown (`.md`)**
- Debounced auto-save (1s) + manual `Ctrl/Cmd + S` save with explicit `Saved / Saving / Unsaved / Error` status.

### 2. File Upload & Import Workflow
- **Import File into New Editable Document** (`POST /api/documents/import`):
  - **Supported file types:** `.txt`, `.md`, `.docx` (max **5 MB**)
  - Converts uploaded files server-side into sanitized rich-text HTML (`mammoth` for `.docx`, `marked` for `.md`, escaped paragraphs for `.txt`), saves the document in MongoDB, and opens it directly in the editor.

### 3. Sharing & Access Control
- Every document has an explicit `ownerId` and a `sharedWith` ACL list (`editor` | `viewer`).
- Dashboard tabs clearly distinguish **All**, **Owned by me**, and **Shared with me**, with badges (`Owner`, `Shared by <Name>`, `Editor`, `View only`).
- Owners can share documents by email (or quick-pick workspace teammates), change collaborator roles (`Editor` / `Viewer`), or revoke access.
- View-only collaborators see a clean read-only banner and disabled editing controls; backend API routes strictly enforce `401`, `403`, and `404` checks.

### 4. Seeded Demo Accounts (For Reviewing Sharing Flows)
On first load, the app seeds 3 demo accounts and 3 starter documents so you can immediately test owned vs. shared workflows:

| Name | Email | Password | Role Title |
| --- | --- | --- | --- |
| **Maya Lin** | `maya@ajaia.demo` | `demo-password-123` | Product Lead |
| **Alex Rivera** | `alex@ajaia.demo` | `demo-password-123` | Staff Engineer |
| **Samira Patel** | `sam@ajaia.demo` | `demo-password-123` | Design Systems |

- **Tip:** Use the **One-Click Demo Account** cards on `/login` or the **Switch Demo Account** menu in the top-right header to hop between Maya (Owner), Alex (Editor), and Samira (Viewer) in one click.

---

## Tech Stack & Dependencies

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5
- **Styling:** Tailwind CSS v4, `lucide-react`
- **Rich-Text Editor:** `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`
- **Database:** MongoDB + `mongoose` (with global connection caching for Vercel serverless)
- **File Parsing & Security:** `mammoth` (`.docx`), `marked` (`.md`), `sanitize-html` (XSS protection)
- **Validation & Auth:** `zod`, Node `crypto` (`scrypt` password hashing + HMAC-SHA256 HTTP-only session cookies)
- **Testing:** `vitest`

---

## Local Setup & Run Instructions

### Prerequisites
- Node.js 20+ and npm
- A MongoDB connection string (free [MongoDB Atlas M0](https://www.mongodb.com/atlas) cluster or local MongoDB)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (Dev & Prod Switching)
Copy `.env.example` to `.env` (or `.env.local`) and fill in your values:

```bash
cp .env.example .env
```

Set `APP_ENV="dev"` or `APP_ENV="prod"` to switch which credentials are active:
- When `APP_ENV="dev"`: uses `DEV_MONGODB_URI`, `DEV_AUTH_SECRET`, and `NEXT_PUBLIC_DEV_APP_URL` (falls back to `MONGODB_URI` / `AUTH_SECRET`).
- When `APP_ENV="prod"`: uses `PROD_MONGODB_URI`, `PROD_AUTH_SECRET`, and `NEXT_PUBLIC_PROD_APP_URL` (falls back to `MONGODB_URI` / `AUTH_SECRET`).
- If `APP_ENV` is omitted, it defaults to `"dev"` in development and `"prod"` when `NODE_ENV=production` (e.g., on Vercel).

### 3. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### 4. Run Tests, Lint, Typecheck, and Production Build
```bash
npm run lint
npm run test
npm run typecheck
npm run build
```

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository into **Vercel**.
3. Add `APP_ENV="prod"` with `PROD_MONGODB_URI` and `PROD_AUTH_SECRET` (or `MONGODB_URI` and `AUTH_SECRET`) in **Vercel Project Settings -> Environment Variables**.
4. In MongoDB Atlas **Network Access**, allow Vercel serverless IPs (or `0.0.0.0/0` for demo evaluation).
5. Deploy and verify `GET /api/health` returns `{ "ok": true, "env": "prod", "database": "connected" }`.

---

## Scope, Tradeoffs & Next Steps

### What Is Working
- End-to-end auth (register, sign in, sign out, 1-click demo account switcher)
- Full document CRUD + inline rename + auto-save + manual save + persistence across refreshes
- Rich-text editing (Bold, Italic, Underline, H1/H2/H3, Bulleted/Numbered lists, Blockquote, Code, Links, Clear Formatting)
- File import (`.txt`, `.md`, `.docx` -> editable doc) with HTML sanitization
- Document ownership & sharing (`Editor` and `Viewer` roles) enforced on both UI and API
- Markdown export (`.md`)
- Automated Vitest suite (permissions, file import & sanitization, auth tokens, API route authorization)

### Intentionally Deprioritized / Partial
- **No external binary/attachment CDN:** Kept file upload tightly scoped to converting `.txt`, `.md`, and `.docx` files directly into editable documents so reviewers only need MongoDB and zero external storage credentials.
- **No live CRDT/WebSocket simultaneous multi-cursor editing:** Serverless Next.js on Vercel does not natively hold persistent WebSocket rooms without external infra (e.g. Liveblocks/Hocuspocus). Instead, this build uses deterministic revision increments and explicit owner/collaborator ACL persistence.
- **No inline commenting threads or document version history diff viewer:** Kept scope tight around core editing, file import, and sharing.

### What I Would Build Next (With 2–4 Additional Hours)
1. **Version History Snapshots:** Store periodic snapshots in a `DocumentRevision` collection with restore/diff UI.
2. **Optimistic Concurrency Conflict Guard:** Compare client `revision` on `PATCH /api/documents/[id]` and surface a merge/reload prompt if two editors edit the same doc concurrently.
3. **Playwright E2E Tests:** Browser-level verification of login -> import `.docx` -> share -> switch account -> verify read-only viewer enforcement.
