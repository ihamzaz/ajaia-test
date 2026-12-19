# Submission Summary — Ajaia Docs

## Submission Links
- **Google Drive Folder URL:** `[PASTE GOOGLE DRIVE FOLDER LINK HERE]`
- **Live Deployed Product URL (Vercel):** `[PASTE VERCEL LIVE URL HERE]`
- **Walkthrough Video URL (Loom / YouTube):** `[PASTE WALKTHROUGH VIDEO LINK HERE]`

---

## Contents Included in This Submission
1. **Source Code:** Full Next.js App Router + TypeScript codebase (`src/`, `tests/`, `package.json`, `.env.example`, config files).
2. **Setup & Run Instructions:** [`README.md`](./README.md)
3. **Architecture Note:** [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
4. **AI-Native Workflow Note:** [`docs/AI_WORKFLOW.md`](./docs/AI_WORKFLOW.md)
5. **Submission Manifest:** [`SUBMISSION.md`](./SUBMISSION.md) (this file)
6. **Walkthrough Video Link:** [`walkthrough-video-url.txt`](./walkthrough-video-url.txt)

---

## Test Accounts (For Reviewing Sharing & Access Control)
All seeded accounts are available via **1-click login** on `/login` and via the **Switch Demo Account** menu in the top-right header, or with password `demo-password-123`:

- `maya@ajaia.demo` — Maya Lin (Product Lead)
- `alex@ajaia.demo` — Alex Rivera (Staff Engineer)
- `sam@ajaia.demo` — Samira Patel (Design Systems)

---

## Status Summary
- **Working End-to-End:**
  - Authentication (register, sign in, sign out, 1-click demo switcher)
  - Document creation, inline rename, rich-text editing (Bold, Italic, Underline, H1–H3, Bulleted/Numbered Lists, Blockquote, Code, Links), auto-save + manual save, MongoDB persistence
  - File import (`.txt`, `.md`, `.docx` up to 5 MB -> new editable document)
  - Sharing (`Owner`, `Editor`, `Viewer` roles) with visible Owned vs. Shared distinction and API authorization
  - Markdown export (`.md`) and Vitest automated test suite
- **Intentionally Deprioritized:**
  - External CDN attachments, real-time WebSocket multi-cursor editing, inline comments, and revision diff history (documented in `README.md` and `docs/ARCHITECTURE.md`).
