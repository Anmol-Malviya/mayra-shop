import mongoose, { Schema, type Document } from "mongoose";

export type ChangeRequestStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "IMPLEMENTED"
  | "ROLLED_BACK";

export interface IChangeRequest extends Document {
  key: string;
  title: string;
  requesterId: string;
  reason: string;
  affectedModules: string[];
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  dbSecurityImpact?: string;
  rollbackPlan: string;
  tests?: string;
  status: ChangeRequestStatus;
  approverId?: string;
  evidence?: string;
  createdAt: Date;
  updatedAt: Date;
}

const changeRequestSchema = new Schema<IChangeRequest>(
  {
    key: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    requesterId: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    affectedModules: [{ type: String, trim: true }],
    riskLevel: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      default: "MEDIUM",
      required: true,
    },
    dbSecurityImpact: { type: String, maxlength: 1000 },
    rollbackPlan: { type: String, required: true, maxlength: 1000 },
    tests: { type: String, maxlength: 1000 },
    status: {
      type: String,
      enum: ["DRAFT", "PENDING_APPROVAL", "APPROVED", "REJECTED", "IMPLEMENTED", "ROLLED_BACK"],
      default: "PENDING_APPROVAL",
      required: true,
    },
    approverId: { type: String, trim: true },
    evidence: { type: String, maxlength: 1000 },
  },
  { timestamps: true },
);

changeRequestSchema.index({ status: 1, createdAt: -1 });

export const ChangeRequestModel: mongoose.Model<IChangeRequest> =
  (mongoose.models.ChangeRequest as mongoose.Model<IChangeRequest>) ||
  mongoose.model<IChangeRequest>("ChangeRequest", changeRequestSchema, "changeRequests");
