import mongoose, { Schema, type Document } from "mongoose";

export type UserStatus = "active" | "suspended" | "deactivated" | "deleted";

export interface IUser extends Document {
  clerkUserId: string;
  email: string;
  phone?: string;
  name?: string;
  avatar?: string;
  status: UserStatus;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    clerkUserId: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    name: { type: String, trim: true, maxlength: 120 },
    avatar: { type: String, trim: true },
    status: {
      type: String,
      enum: ["active", "suspended", "deactivated", "deleted"],
      default: "active",
      index: true,
    },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 });
userSchema.index({ status: 1, createdAt: -1 });

export const UserModel: mongoose.Model<IUser> =
  (mongoose.models.User as mongoose.Model<IUser>) ||
  mongoose.model<IUser>("User", userSchema, "users");
