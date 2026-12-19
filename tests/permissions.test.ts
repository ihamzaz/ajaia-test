import { describe, expect, it } from "vitest";
import {
  canDeleteDocument,
  canEditDocument,
  canManageSharing,
  canViewDocument,
  getDocumentAccessRole,
} from "@/lib/permissions";

describe("Document permissions & sharing ACL", () => {
  const doc = {
    ownerId: "user-owner",
    sharedWith: [
      { userId: "user-editor", role: "editor" as const },
      { userId: "user-viewer", role: "viewer" as const },
    ],
  };

  it("identifies owner, editor, viewer, and unauthorized users", () => {
    expect(getDocumentAccessRole(doc, "user-owner")).toBe("owner");
    expect(getDocumentAccessRole(doc, "user-editor")).toBe("editor");
    expect(getDocumentAccessRole(doc, "user-viewer")).toBe("viewer");
    expect(getDocumentAccessRole(doc, "user-stranger")).toBeNull();
    expect(getDocumentAccessRole(doc, "")).toBeNull();
  });

  it("enforces view, edit, share, and delete boundaries", () => {
    // Owner
    expect(canViewDocument(doc, "user-owner")).toBe(true);
    expect(canEditDocument(doc, "user-owner")).toBe(true);
    expect(canManageSharing(doc, "user-owner")).toBe(true);
    expect(canDeleteDocument(doc, "user-owner")).toBe(true);

    // Editor can view & edit, cannot manage sharing or delete
    expect(canViewDocument(doc, "user-editor")).toBe(true);
    expect(canEditDocument(doc, "user-editor")).toBe(true);
    expect(canManageSharing(doc, "user-editor")).toBe(false);
    expect(canDeleteDocument(doc, "user-editor")).toBe(false);

    // Viewer can only view
    expect(canViewDocument(doc, "user-viewer")).toBe(true);
    expect(canEditDocument(doc, "user-viewer")).toBe(false);
    expect(canManageSharing(doc, "user-viewer")).toBe(false);
    expect(canDeleteDocument(doc, "user-viewer")).toBe(false);

    // Unauthorized user has no access
    expect(canViewDocument(doc, "user-stranger")).toBe(false);
    expect(canEditDocument(doc, "user-stranger")).toBe(false);
    expect(canManageSharing(doc, "user-stranger")).toBe(false);
    expect(canDeleteDocument(doc, "user-stranger")).toBe(false);
  });

  it("handles ObjectId-like objects with toString()", () => {
    const objectIdLike = { toString: () => "user-owner" };
    expect(
      getDocumentAccessRole({ ownerId: objectIdLike, sharedWith: [] }, "user-owner")
    ).toBe("owner");
  });
});
