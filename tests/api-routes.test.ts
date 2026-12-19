import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireAuth = vi.fn();
const mockConnectToDatabase = vi.fn();
const mockFindById = vi.fn();
const mockFindPopulatedDocumentById = vi.fn();
const mockFindUserOne = vi.fn();

vi.mock("@/lib/api-utils", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api-utils")>(
    "@/lib/api-utils"
  );
  return {
    ...actual,
    requireAuthenticatedUser: (...args: unknown[]) => mockRequireAuth(...args),
  };
});

vi.mock("@/lib/db", () => ({
  connectToDatabase: (...args: unknown[]) => mockConnectToDatabase(...args),
}));

vi.mock("@/lib/document-queries", () => ({
  findPopulatedDocumentById: (...args: unknown[]) =>
    mockFindPopulatedDocumentById(...args),
  findUserDocuments: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/models/Document", () => ({
  DocumentModel: {
    findById: (...args: unknown[]) => mockFindById(...args),
  },
}));

vi.mock("@/models/User", () => ({
  UserModel: {
    findOne: (...args: unknown[]) => mockFindUserOne(...args),
  },
}));

import { PATCH, DELETE } from "@/app/api/documents/[id]/route";
import { POST as SHARE_POST } from "@/app/api/documents/[id]/share/route";

const OWNER_ID = "507f1f77bcf86cd799439011";
const VIEWER_ID = "507f1f77bcf86cd799439022";
const DOC_ID = "507f1f77bcf86cd799439099";

describe("Document & Share API route authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConnectToDatabase.mockResolvedValue({});
  });

  it("rejects unauthenticated PATCH requests with 401", async () => {
    mockRequireAuth.mockResolvedValue({
      errorResponse: new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
      }),
    });

    const req = new Request(`http://localhost/api/documents/${DOC_ID}`, {
      method: "PATCH",
      body: JSON.stringify({ title: "Updated" }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: DOC_ID }) });
    expect(res.status).toBe(401);
  });

  it("blocks viewer from editing a document with 403", async () => {
    mockRequireAuth.mockResolvedValue({
      user: {
        id: VIEWER_ID,
        name: "Samira Patel",
        email: "sam@ajaia.demo",
        roleTitle: "Design Systems",
        avatarColor: "#D97706",
      },
    });

    mockFindById.mockResolvedValue({
      _id: DOC_ID,
      ownerId: { toString: () => OWNER_ID },
      sharedWith: [{ userId: { toString: () => VIEWER_ID }, role: "viewer" }],
    });

    const req = new Request(`http://localhost/api/documents/${DOC_ID}`, {
      method: "PATCH",
      body: JSON.stringify({ title: "Illegal edit" }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: DOC_ID }) });
    expect(res.status).toBe(403);
  });

  it("blocks non-owner from deleting a document with 403", async () => {
    mockRequireAuth.mockResolvedValue({
      user: {
        id: VIEWER_ID,
        name: "Samira Patel",
        email: "sam@ajaia.demo",
        roleTitle: "Design Systems",
        avatarColor: "#D97706",
      },
    });

    mockFindById.mockResolvedValue({
      _id: DOC_ID,
      ownerId: { toString: () => OWNER_ID },
      sharedWith: [{ userId: { toString: () => VIEWER_ID }, role: "editor" }],
    });

    const req = new Request(`http://localhost/api/documents/${DOC_ID}`, {
      method: "DELETE",
    });
    const res = await DELETE(req, { params: Promise.resolve({ id: DOC_ID }) });
    expect(res.status).toBe(403);
  });

  it("rejects self-sharing with 400", async () => {
    mockRequireAuth.mockResolvedValue({
      user: {
        id: OWNER_ID,
        name: "Maya Lin",
        email: "maya@ajaia.demo",
        roleTitle: "Product Lead",
        avatarColor: "#4F46E5",
      },
    });

    mockFindById.mockResolvedValue({
      _id: DOC_ID,
      ownerId: { toString: () => OWNER_ID },
      sharedWith: [],
    });

    const req = new Request(`http://localhost/api/documents/${DOC_ID}/share`, {
      method: "POST",
      body: JSON.stringify({ email: "maya@ajaia.demo", role: "editor" }),
    });
    const res = await SHARE_POST(req, {
      params: Promise.resolve({ id: DOC_ID }),
    });
    expect(res.status).toBe(400);
  });
});
