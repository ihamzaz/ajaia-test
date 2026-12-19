import {
  getDocumentAccessRole,
  type ShareRole,
} from "@/lib/permissions";
import { createSnippet } from "@/lib/sanitize";
import type {
  CollaboratorDTO,
  DocumentDetailDTO,
  DocumentListItemDTO,
  UserSummary,
} from "@/types/docs";

interface PopulatedUserLike {
  _id: { toString(): string };
  name: string;
  email: string;
  roleTitle?: string;
  avatarColor?: string;
}

interface PopulatedShareLike {
  userId: PopulatedUserLike | { toString(): string } | null;
  role: ShareRole;
  sharedAt?: Date;
}

export interface PopulatedDocumentLike {
  _id: { toString(): string };
  title: string;
  contentHtml?: string;
  contentText?: string;
  ownerId: PopulatedUserLike;
  sharedWith?: PopulatedShareLike[];
  sourceFile?: {
    originalName: string;
    fileType: "txt" | "md" | "docx";
  };
  lastEditedByName: string;
  revision: number;
  createdAt: Date;
  updatedAt: Date;
}

function isPopulatedUser(val: unknown): val is PopulatedUserLike {
  return Boolean(
    val &&
      typeof val === "object" &&
      "email" in val &&
      "name" in val &&
      "_id" in val
  );
}

export function serializeUser(user: PopulatedUserLike): UserSummary {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    roleTitle: user.roleTitle ?? "Team Member",
    avatarColor: user.avatarColor ?? "#4F46E5",
  };
}

function serializeCollaborators(
  sharedWith: PopulatedShareLike[] = []
): CollaboratorDTO[] {
  const result: CollaboratorDTO[] = [];
  for (const entry of sharedWith) {
    if (!entry.userId || !isPopulatedUser(entry.userId)) continue;
    result.push({
      userId: entry.userId._id.toString(),
      name: entry.userId.name,
      email: entry.userId.email,
      roleTitle: entry.userId.roleTitle ?? "Team Member",
      avatarColor: entry.userId.avatarColor ?? "#4F46E5",
      role: entry.role,
      sharedAt: (entry.sharedAt ?? new Date()).toISOString(),
    });
  }
  return result;
}

export function serializeDocumentListItem(
  doc: PopulatedDocumentLike,
  currentUserId: string
): DocumentListItemDTO {
  const ownerIdStr = doc.ownerId._id.toString();
  const sharedEntries = (doc.sharedWith ?? [])
    .filter((s) => Boolean(s.userId))
    .map((s) => ({
      userId: isPopulatedUser(s.userId)
        ? s.userId._id.toString()
        : (s.userId as { toString(): string }).toString(),
      role: s.role,
    }));

  const accessRole =
    getDocumentAccessRole(
      { ownerId: ownerIdStr, sharedWith: sharedEntries },
      currentUserId
    ) ?? "viewer";

  return {
    id: doc._id.toString(),
    title: doc.title,
    snippet: createSnippet(doc.contentText ?? ""),
    accessRole,
    isOwner: ownerIdStr === currentUserId,
    owner: serializeUser(doc.ownerId),
    sharedWith: serializeCollaborators(doc.sharedWith),
    sourceFile: doc.sourceFile
      ? {
          originalName: doc.sourceFile.originalName,
          fileType: doc.sourceFile.fileType,
        }
      : undefined,
    lastEditedByName: doc.lastEditedByName,
    revision: doc.revision ?? 1,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeDocumentDetail(
  doc: PopulatedDocumentLike,
  currentUserId: string
): DocumentDetailDTO {
  return {
    ...serializeDocumentListItem(doc, currentUserId),
    contentHtml: doc.contentHtml ?? "<p></p>",
    contentText: doc.contentText ?? "",
  };
}
