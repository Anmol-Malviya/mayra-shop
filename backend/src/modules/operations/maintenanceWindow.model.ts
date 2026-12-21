import mongoose, { Schema, type Document } from "mongoose";

export type MaintenanceStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface IMaintenanceWindow extends Document {
  key: string;
  title: string;
  description?: string;
  environment: "development" | "staging" | "production";
  affectedServices: string[];
  startAt: Date;
  endAt: Date;
  ownerId: string;
  impact?: string;
  customerMessage: string;
  approverId?: string;
  status: MaintenanceStatus;
  createdAt: Date;
  updatedAt: Date;
}

const maintenanceWindowSchema = new Schema<IMaintenanceWindow>(
  {
    key: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    environment: {
      type: String,
      enum: ["development", "staging", "production"],
      default: "production",
      required: true,
    },
    affectedServices: [{ type: String, trim: true }],
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    ownerId: { type: String, required: true, trim: true },
    impact: { type: String, trim: true, maxlength: 500 },
    customerMessage: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
      default: "We are performing scheduled maintenance. Please check back shortly.",
    },
    approverId: { type: String, trim: true },
    status: {
      type: String,
      enum: [
        "DRAFT",
        "PENDING_APPROVAL",
        "APPROVED",
        "SCHEDULED",
        "IN_PROGRESS",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "PENDING_APPROVAL",
      required: true,
    },
  },
  { timestamps: true },
);

maintenanceWindowSchema.index({ status: 1, startAt: -1 });

export const MaintenanceWindowModel: mongoose.Model<IMaintenanceWindow> =
  (mongoose.models.MaintenanceWindow as mongoose.Model<IMaintenanceWindow>) ||
  mongoose.model<IMaintenanceWindow>(
    "MaintenanceWindow",
    maintenanceWindowSchema,
    "maintenanceWindows",
  );
