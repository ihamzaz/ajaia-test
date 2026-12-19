export type ShareRole = "editor" | "viewer";
export type DocumentAccessRole = "owner" | ShareRole;

export interface ShareEntryLike {
  userId: string | { toString(): string };
  role: ShareRole;
}

export interface DocumentPermissionTarget {
  ownerId: string | { toString(): string };
  sharedWith?: ShareEntryLike[];
}

function normalizeId(value: string | { toString(): string }): string {
  return typeof value === "string" ? value : value.toString();
}

export function getDocumentAccessRole(
  doc: DocumentPermissionTarget,
  userId: string
): DocumentAccessRole | null {
  if (!userId) return null;

  if (normalizeId(doc.ownerId) === userId) {
    return "owner";
  }

  const sharedEntry = doc.sharedWith?.find(
    (entry) => normalizeId(entry.userId) === userId
  );

  return sharedEntry ? sharedEntry.role : null;
}

export function canViewDocument(
  doc: DocumentPermissionTarget,
  userId: string
): boolean {
  return getDocumentAccessRole(doc, userId) !== null;
}

export function canEditDocument(
  doc: DocumentPermissionTarget,
  userId: string
): boolean {
  const role = getDocumentAccessRole(doc, userId);
  return role === "owner" || role === "editor";
}

export function canManageSharing(
  doc: DocumentPermissionTarget,
  userId: string
): boolean {
  return getDocumentAccessRole(doc, userId) === "owner";
}

export function canDeleteDocument(
  doc: DocumentPermissionTarget,
  userId: string
): boolean {
  return getDocumentAccessRole(doc, userId) === "owner";
}
