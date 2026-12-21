import mongoose, { Schema, type Document } from "mongoose";

export type IssueStatus =
  | "OPEN"
  | "ACKNOWLEDGED"
  | "INVESTIGATING"
  | "FIXED"
  | "VERIFIED"
  | "CLOSED";

export interface ITechnicalIssue extends Document {
  issueKey: string;
  fingerprint: string;
  title: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  category: string;
  service: string;
  status: IssueStatus;
  ownerId?: string;
  count: number;
  firstSeenAt: Date;
  lastSeenAt: Date;
  releaseRef?: string;
  requestIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const technicalIssueSchema = new Schema<ITechnicalIssue>(
  {
    issueKey: { type: String, required: true, unique: true, uppercase: true, trim: true },
    fingerprint: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 240 },
    severity: {
      type: String,
      enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW"],
      default: "MEDIUM",
      required: true,
    },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    service: { type: String, required: true, trim: true, maxlength: 80 },
    status: {
      type: String,
      enum: ["OPEN", "ACKNOWLEDGED", "INVESTIGATING", "FIXED", "VERIFIED", "CLOSED"],
      default: "OPEN",
      required: true,
    },
    ownerId: { type: String, trim: true },
    count: { type: Number, required: true, default: 1, min: 1 },
    firstSeenAt: { type: Date, required: true, default: Date.now },
    lastSeenAt: { type: Date, required: true, default: Date.now },
    releaseRef: { type: String, trim: true, maxlength: 80 },
    requestIds: [{ type: String, trim: true }],
  },
  { timestamps: true },
);

technicalIssueSchema.index({ status: 1, severity: 1, lastSeenAt: -1 });

export const TechnicalIssueModel: mongoose.Model<ITechnicalIssue> =
  (mongoose.models.TechnicalIssue as mongoose.Model<ITechnicalIssue>) ||
  mongoose.model<ITechnicalIssue>("TechnicalIssue", technicalIssueSchema, "technicalIssues");
