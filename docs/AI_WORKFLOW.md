# AI-Native Workflow Note

## 1. AI Tools Used
- **Antigravity (AI Coding Agent)** for architectural decomposition, TypeScript/Next.js scaffolding, Mongoose schemas, API route handlers, TipTap UI components, and Vitest test suites.

---

## 2. Where AI Materially Sped Up Delivery
- **Boilerplate & Vertical Slice Velocity:** Rapidly generating typed DTO serializers, `zod` validation schemas, and REST route handlers (`/api/documents`, `/api/documents/import`, `/api/documents/[id]`, `/api/documents/[id]/share`) from a single coherent domain model.
- **File Conversion Pipeline:** Wiring `mammoth` (`.docx`), `marked` (`.md`), and `sanitize-html` into a unified server-side importer with consistent size/extension error handling.
- **Test Coverage:** Generating focused unit and route-authorization tests across permissions, token signing, XSS sanitization, and 401/403 API boundaries.

---

## 3. Where Human Judgment Overrode or Changed AI Output
- **Removing Unnecessary External Storage (Cloudinary):** Originally planned to add Cloudinary for binary document attachments alongside file import. Reviewing the product scope showed that `.txt`/`.md`/`.docx` import-to-editable-document already delivers the core document workflow cleanly in MongoDB alone, so we cut Cloudinary to remove unnecessary env setup, dependencies, and failure surfaces.
- **TipTap v3 Extension Deduplication & SSR Hydration:** Initial TipTap setup assumptions included separate `@tiptap/extension-underline` and `@tiptap/extension-link` registrations alongside `StarterKit`. Inspecting the installed `@tiptap/starter-kit` v3 type definitions showed that `StarterKit` v3 already bundles both `Underline` and `Link`, and Next.js 16 SSR requires `immediatelyRender: false` on `useEditor` to prevent hydration mismatches. We consolidated on `StarterKit` configuration directly.
- **Security Hardening:** Ensured `sanitize-html` strips `<script>`, inline event handlers (`onclick`, `onerror`), and `javascript:` URLs on *both* file import and `PATCH /api/documents/[id]`, rather than trusting client-supplied TipTap HTML.

---

## 4. Verification & Reliability Checks
1. **Automated Tests (`npm run test`):** Verified tests across permissions (`owner`/`editor`/`viewer`), file import & XSS sanitization, password hashing & HMAC session tokens, and API route `401`/`403`/`400` guards.
2. **Lint & Typechecking (`npm run lint`, `npm run typecheck`):** Verified ESLint 9 flat config rules and strict TypeScript compilation across server and client boundaries.
3. **Production Build (`npm run build`):** Verified Next.js 16 Turbopack compilation and route generation ahead of Vercel deployment.
4. **Pre-Deployment Smoke Test Checklist (Run with Live MongoDB Env Vars):** Verify document creation, rich-text formatting, page refresh persistence, `.md`/`.docx` import, and `Owner` -> `Editor` -> `Viewer` role enforcement via account switching against your local `.env.local` or live Vercel deployment before recording the walkthrough video.
