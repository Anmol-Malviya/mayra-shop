import mongoose, { Schema, type Document } from "mongoose";

export type ReleaseEnvironment = "development" | "staging" | "production";

export interface IRelease extends Document {
  version: string;
  environment: ReleaseEnvironment;
  branch: string;
  commitSha: string;
  buildStatus: "pending" | "building" | "passed" | "failed";
  deployStatus: "pending" | "approved" | "deploying" | "deployed" | "rolled_back" | "failed";
  initiatorId: string;
  approverId?: string;
  changelog?: string;
  features: string[];
  fixes: string[];
  knownIssues: string[];
  testEvidence?: string;
  healthResult?: string;
  rollbackRef?: string;
  createdAt: Date;
  updatedAt: Date;
}

const releaseSchema = new Schema<IRelease>(
  {
    version: { type: String, required: true, trim: true, maxlength: 60 },
    environment: {
      type: String,
      enum: ["development", "staging", "production"],
      required: true,
    },
    branch: { type: String, required: true, trim: true, maxlength: 120 },
    commitSha: { type: String, required: true, trim: true, maxlength: 64 },
    buildStatus: {
      type: String,
      enum: ["pending", "building", "passed", "failed"],
      default: "pending",
      required: true,
    },
    deployStatus: {
      type: String,
      enum: ["pending", "approved", "deploying", "deployed", "rolled_back", "failed"],
      default: "pending",
      required: true,
    },
    initiatorId: { type: String, required: true, trim: true },
    approverId: { type: String, trim: true },
    changelog: { type: String, maxlength: 4000 },
    features: [{ type: String, trim: true }],
    fixes: [{ type: String, trim: true }],
    knownIssues: [{ type: String, trim: true }],
    testEvidence: { type: String, maxlength: 1000 },
    healthResult: { type: String, maxlength: 500 },
    rollbackRef: { type: String, trim: true, maxlength: 120 },
  },
  { timestamps: true },
);

releaseSchema.index({ version: 1, environment: 1 }, { unique: true });
releaseSchema.index({ environment: 1, createdAt: -1 });

export const ReleaseModel: mongoose.Model<IRelease> =
  (mongoose.models.Release as mongoose.Model<IRelease>) ||
  mongoose.model<IRelease>("Release", releaseSchema, "releases");
