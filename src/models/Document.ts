import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const sharedWithSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: ["editor", "viewer"],
      default: "editor",
      required: true,
    },
    sharedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const sourceFileSchema = new Schema(
  {
    originalName: { type: String, required: true },
    fileType: { type: String, enum: ["txt", "md", "docx"], required: true },
  },
  { _id: false }
);

const documentSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      default: "Untitled document",
      maxlength: 180,
    },
    contentHtml: {
      type: String,
      default: "<p></p>",
    },
    contentText: {
      type: String,
      default: "",
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sharedWith: {
      type: [sharedWithSchema],
      default: [],
    },
    sourceFile: {
      type: sourceFileSchema,
      default: undefined,
    },
    lastEditedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastEditedByName: {
      type: String,
      required: true,
    },
    revision: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
  }
);

documentSchema.index({ ownerId: 1, updatedAt: -1 });
documentSchema.index({ "sharedWith.userId": 1, updatedAt: -1 });

export type DocumentSchemaType = InferSchemaType<typeof documentSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const DocumentModel: Model<DocumentSchemaType> =
  (mongoose.models.Document as Model<DocumentSchemaType>) ||
  mongoose.model<DocumentSchemaType>("Document", documentSchema);
