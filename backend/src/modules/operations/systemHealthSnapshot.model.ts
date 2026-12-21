import mongoose, { Schema, type Document } from "mongoose";

export interface ISystemHealthSnapshot extends Document {
  service: string;
  environment: "development" | "staging" | "production";
  status: "HEALTHY" | "DEGRADED" | "DOWN";
  latencyMs: number;
  errorRate: number;
  timestamp: Date;
}

const systemHealthSnapshotSchema = new Schema<ISystemHealthSnapshot>(
  {
    service: { type: String, required: true, trim: true, maxlength: 80 },
    environment: {
      type: String,
      enum: ["development", "staging", "production"],
      default: "production",
      required: true,
    },
    status: {
      type: String,
      enum: ["HEALTHY", "DEGRADED", "DOWN"],
      required: true,
    },
    latencyMs: { type: Number, required: true, min: 0 },
    errorRate: { type: Number, required: true, min: 0, max: 1 },
    timestamp: { type: Date, required: true, default: Date.now },
  },
  { timestamps: false, versionKey: false },
);

systemHealthSnapshotSchema.index({ service: 1, timestamp: -1 });

export const SystemHealthSnapshotModel: mongoose.Model<ISystemHealthSnapshot> =
  (mongoose.models.SystemHealthSnapshot as mongoose.Model<ISystemHealthSnapshot>) ||
  mongoose.model<ISystemHealthSnapshot>(
    "SystemHealthSnapshot",
    systemHealthSnapshotSchema,
    "systemHealthSnapshots",
  );
