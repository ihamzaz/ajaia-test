# Architecture Note — Ajaia Docs

## 1. Product Priorities & Scoping Decisions

Within a 4–6 hour timebox, trying to build real-time OT/CRDT multi-cursor presence alongside full CRUD, file parsing, and sharing creates brittle half-finished surfaces. Instead, I prioritized **depth on the four core workflows**:

1. **Reliable Rich-Text Editing & Persistence** — Using TipTap (ProseMirror) rather than raw `contentEditable`/`execCommand` avoids cross-browser HTML corruption around nested lists and heading transitions.
2. **Frictionless Sharing Verification** — Reviewers need to verify `Owner` vs. `Editor` vs. `Viewer` boundaries in under 30 seconds. I implemented real MongoDB users + signed HTTP-only session cookies *plus* a 1-click Demo Account Switcher in the header.
3. **Zero-Friction File Import** — Uploading `.txt`, `.md`, and `.docx` files converts them directly on the server into sanitized rich-text documents stored in MongoDB, fulfilling the file workflow cleanly without adding third-party blob/CDN dependencies.
4. **Server-Side Security & Validation** — All HTML from TipTap or imported files is sanitized with `sanitize-html`, request payloads are validated with `zod`, and every API endpoint enforces authorization independently of the UI.

---

## 2. System Architecture

```text
Browser (Next.js App Router + TipTap Editor)
   │
   ├── RSC Pages (/, /login, /docs/[id])
   │      └─ Reads HTTP-only HMAC session cookie -> loads MongoDB docs directly on server
   │
   └── REST API Routes (/api/auth/*, /api/documents/*, /api/health)
          ├─ Auth: scrypt password hashing + HMAC-SHA256 signed cookies
          ├─ Validation: zod schemas + 5 MB file limit + .txt/.md/.docx allowlist
          ├─ Import Pipeline: .txt / .md (marked) / .docx (mammoth) -> sanitize-html
          └─ Persistence: MongoDB via Mongoose (cached global connection pool for Vercel)
```

---

## 3. Data Model (`MongoDB` / `Mongoose`)

- **`User`**: `name`, `email` (unique), `passwordHash` (salted `scrypt`), `roleTitle`, `avatarColor`.
- **`Document`**:
  - `title`, `contentHtml` (sanitized), `contentText` (plain text for search & card snippets)
  - `ownerId` (indexed ref `User`)
  - `sharedWith`: `[{ userId, role: 'editor' | 'viewer', sharedAt }]` (indexed on `sharedWith.userId`)
  - `sourceFile`: optional `{ originalName, fileType }` when created via file import
  - `lastEditedBy`, `lastEditedByName`, `revision`

---

## 4. Key Tradeoffs

| Decision | Chosen Approach | Tradeoff / Alternative |
| --- | --- | --- |
| **Document Format** | Sanitized HTML (`contentHtml`) + plain text (`contentText`) | Simpler to import `.docx`/`.md` and export `.md` than TipTap JSON, while `sanitize-html` prevents XSS. |
| **Collaboration Model** | Role-based sharing + debounced auto-save | Avoided WebSocket/CRDT servers (Yjs/Liveblocks) that complicate zero-cost Vercel deployment; easy to layer on later. |
| **Auth** | Custom `scrypt` + HMAC cookie | Zero external auth service cost or setup for reviewers, while still enforcing real HTTP-only cookies and DB users. |
| **File Storage** | Direct server-side `.txt`/`.md`/`.docx` import into MongoDB | Removed external CDN/blob storage (e.g. Cloudinary) to eliminate extra API keys and keep deployment minimal. |
