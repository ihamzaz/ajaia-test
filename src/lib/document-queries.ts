import mongoose from "mongoose";
import { DocumentModel } from "@/models/Document";
import type { PopulatedDocumentLike } from "@/lib/serializer";

const USER_PROJECTION = "name email roleTitle avatarColor";

export async function findPopulatedDocumentById(
  documentId: string
): Promise<PopulatedDocumentLike | null> {
  if (!mongoose.Types.ObjectId.isValid(documentId)) return null;

  const doc = await DocumentModel.findById(documentId)
    .populate("ownerId", USER_PROJECTION)
    .populate("sharedWith.userId", USER_PROJECTION)
    .lean();

  return doc as unknown as PopulatedDocumentLike | null;
}

export async function findUserDocuments(
  userId: string,
  filter: "all" | "owned" | "shared" = "all",
  query = ""
): Promise<PopulatedDocumentLike[]> {
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const ownershipClause =
    filter === "owned"
      ? { ownerId: userObjectId }
      : filter === "shared"
      ? {
          ownerId: { $ne: userObjectId },
          "sharedWith.userId": userObjectId,
        }
      : {
          $or: [
            { ownerId: userObjectId },
            { "sharedWith.userId": userObjectId },
          ],
        };

  const trimmedQuery = query.trim();
  const mongoFilter = trimmedQuery
    ? {
        $and: [
          ownershipClause,
          {
            $or: [
              { title: { $regex: escapeRegex(trimmedQuery), $options: "i" } },
              {
                contentText: {
                  $regex: escapeRegex(trimmedQuery),
                  $options: "i",
                },
              },
            ],
          },
        ],
      }
    : ownershipClause;

  const docs = await DocumentModel.find(mongoFilter)
    .populate("ownerId", USER_PROJECTION)
    .populate("sharedWith.userId", USER_PROJECTION)
    .sort({ updatedAt: -1 })
    .lean();

  return docs as unknown as PopulatedDocumentLike[];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
