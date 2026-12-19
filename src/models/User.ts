import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    roleTitle: {
      type: String,
      default: "Team Member",
      trim: true,
      maxlength: 80,
    },
    avatarColor: {
      type: String,
      default: "#4F46E5",
    },
  },
  {
    timestamps: true,
  }
);

export type UserSchemaType = InferSchemaType<typeof userSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const UserModel: Model<UserSchemaType> =
  (mongoose.models.User as Model<UserSchemaType>) ||
  mongoose.model<UserSchemaType>("User", userSchema);
