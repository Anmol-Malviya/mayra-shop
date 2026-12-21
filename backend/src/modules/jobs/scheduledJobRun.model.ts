import mongoose, { Schema, type Document } from "mongoose";

export type ScheduledJobName =
  | "reservation_expiry"
  | "webhook_retry"
  | "payment_reconciliation"
  | "notifications"
  | "cleanup";

export type ScheduledJobStatus = "running" | "completed" | "failed";

export interface IScheduledJobRun extends Document {
  jobName: ScheduledJobName;
  executionId: string;
  status: ScheduledJobStatus;
  startedAt: Date;
  finishedAt?: Date;
  durationMs?: number;
  attempt: number;
  processedCount: number;
  failedCount: number;
  errorMessage?: string;
  resourceRef?: string;
}

const scheduledJobRunSchema = new Schema<IScheduledJobRun>(
  {
    jobName: {
      type: String,
      required: true,
      enum: ["reservation_expiry", "webhook_retry", "payment_reconciliation", "notifications", "cleanup"],
    },
    executionId: { type: String, required: true, unique: true, trim: true },
    status: {
      type: String,
      required: true,
      enum: ["running", "completed", "failed"],
      default: "running",
    },
    startedAt: { type: Date, required: true, default: Date.now },
    finishedAt: { type: Date },
    durationMs: { type: Number, min: 0 },
    attempt: { type: Number, required: true, default: 1, min: 1 },
    processedCount: { type: Number, required: true, default: 0, min: 0 },
    failedCount: { type: Number, required: true, default: 0, min: 0 },
    errorMessage: { type: String, maxlength: 1000 },
    resourceRef: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: false, versionKey: false },
);

scheduledJobRunSchema.index({ jobName: 1, startedAt: -1 });

export const ScheduledJobRunModel: mongoose.Model<IScheduledJobRun> =
  (mongoose.models.ScheduledJobRun as mongoose.Model<IScheduledJobRun>) ||
  mongoose.model<IScheduledJobRun>("ScheduledJobRun", scheduledJobRunSchema, "scheduledJobRuns");
