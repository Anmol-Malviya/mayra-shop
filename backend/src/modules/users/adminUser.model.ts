import mongoose, { Schema, type Document } from "mongoose";
import type { IRole } from "./role.model.js";

export type AdminUserStatus = "active" | "suspended" | "deactivated";

export interface IAdminUser extends Document {
  clerkUserId: string;
  email: string;
  roleIds: mongoose.Types.ObjectId[] | IRole[];
  status: AdminUserStatus;
  creator?: string;
  createdAt: Date;
  updatedAt: Date;
}

const adminUserSchema = new Schema<IAdminUser>(
  {
    clerkUserId: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    roleIds: [{ type: Schema.Types.ObjectId, ref: "Role", required: true }],
    status: {
      type: String,
      enum: ["active", "suspended", "deactivated"],
      default: "active",
      index: true,
    },
    creator: { type: String, trim: true },
  },
  { timestamps: true },
);

adminUserSchema.index({ email: 1 });

export const AdminUserModel: mongoose.Model<IAdminUser> =
  (mongoose.models.AdminUser as mongoose.Model<IAdminUser>) ||
  mongoose.model<IAdminUser>("AdminUser", adminUserSchema, "adminUsers");
