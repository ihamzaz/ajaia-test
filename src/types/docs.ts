import type { DocumentAccessRole, ShareRole } from "@/lib/permissions";

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  avatarColor: string;
}

export interface CollaboratorDTO {
  userId: string;
  name: string;
  email: string;
  roleTitle: string;
  avatarColor: string;
  role: ShareRole;
  sharedAt: string;
}

export interface SourceFileDTO {
  originalName: string;
  fileType: "txt" | "md" | "docx";
}

export interface DocumentListItemDTO {
  id: string;
  title: string;
  snippet: string;
  accessRole: DocumentAccessRole;
  isOwner: boolean;
  owner: UserSummary;
  sharedWith: CollaboratorDTO[];
  sourceFile?: SourceFileDTO;
  lastEditedByName: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentDetailDTO extends DocumentListItemDTO {
  contentHtml: string;
  contentText: string;
}
