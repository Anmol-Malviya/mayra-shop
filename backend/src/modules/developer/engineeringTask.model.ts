import mongoose, { Schema, type Document } from "mongoose";

export type TaskPriority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type TaskStatus =
  | "BACKLOG"
  | "TODO"
  | "IN_PROGRESS"
  | "IN_REVIEW"
  | "BLOCKED"
  | "TESTING"
  | "COMPLETED"
  | "CANCELLED";

export interface IEngineeringTask extends Document {
  taskKey: string;
  projectId?: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  module: string;
  priority: TaskPriority;
  status: TaskStatus;
  assigneeId?: string;
  reporterId: string;
  dueDate?: Date;
  acceptanceCriteria?: string;
  dependencies: string[];
  relatedIssueIds: mongoose.Types.ObjectId[];
  prRef?: string;
  releaseId?: mongoose.Types.ObjectId;
  completionEvidence?: string;
  createdAt: Date;
  updatedAt: Date;
}

const engineeringTaskSchema = new Schema<IEngineeringTask>(
  {
    taskKey: { type: String, required: true, unique: true, uppercase: true, trim: true },
    projectId: { type: Schema.Types.ObjectId, ref: "DeveloperProject" },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    module: { type: String, required: true, trim: true, maxlength: 80 },
    priority: {
      type: String,
      enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW"],
      default: "MEDIUM",
      required: true,
    },
    status: {
      type: String,
      enum: [
        "BACKLOG",
        "TODO",
        "IN_PROGRESS",
        "IN_REVIEW",
        "BLOCKED",
        "TESTING",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "TODO",
      required: true,
    },
    assigneeId: { type: String, trim: true },
    reporterId: { type: String, required: true, trim: true },
    dueDate: { type: Date },
    acceptanceCriteria: { type: String, maxlength: 2000 },
    dependencies: [{ type: String, trim: true }],
    relatedIssueIds: [{ type: Schema.Types.ObjectId, ref: "TechnicalIssue" }],
    prRef: { type: String, trim: true, maxlength: 200 },
    releaseId: { type: Schema.Types.ObjectId, ref: "Release" },
    completionEvidence: { type: String, maxlength: 1000 },
  },
  { timestamps: true },
);

engineeringTaskSchema.index({ assigneeId: 1, status: 1 });
engineeringTaskSchema.index({ projectId: 1, status: 1 });

export const EngineeringTaskModel: mongoose.Model<IEngineeringTask> =
  (mongoose.models.EngineeringTask as mongoose.Model<IEngineeringTask>) ||
  mongoose.model<IEngineeringTask>("EngineeringTask", engineeringTaskSchema, "engineeringTasks");
