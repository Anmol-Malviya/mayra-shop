import mongoose, { Schema, type Document } from "mongoose";
import { VALID_ROLES, type Permission, type UserRole } from "../../middleware/rbac.js";

export interface IRole extends Document {
  name: UserRole;
  permissions: Permission[];
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      enum: VALID_ROLES,
    },
    permissions: [{ type: String, trim: true }],
    description: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true },
);

export const RoleModel: mongoose.Model<IRole> =
  (mongoose.models.Role as mongoose.Model<IRole>) ||
  mongoose.model<IRole>("Role", roleSchema, "roles");
