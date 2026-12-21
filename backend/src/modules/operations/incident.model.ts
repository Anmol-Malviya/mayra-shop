import mongoose, { Schema, type Document } from "mongoose";

export type IncidentSeverity = "SEV-1" | "SEV-2" | "SEV-3" | "SEV-4";
export type IncidentStatus = "OPEN" | "INVESTIGATING" | "MITIGATED" | "RESOLVED" | "CLOSED";

export interface IIncidentTimelineEntry {
  status: string;
  note: string;
  actorId: string;
  at: Date;
}

export interface IIncident extends Document {
  key: string;
  title: string;
  severity: IncidentSeverity;
  category: string;
  affectedServices: string[];
  ownerId: string;
  status: IncidentStatus;
  timeline: IIncidentTimelineEntry[];
  impact?: string;
  rootCause?: string;
  resolution?: string;
  createdAt: Date;
  updatedAt: Date;
}

const incidentTimelineSchema = new Schema<IIncidentTimelineEntry>(
  {
    status: { type: String, required: true, trim: true },
    note: { type: String, required: true, trim: true, maxlength: 1000 },
    actorId: { type: String, required: true, trim: true },
    at: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const incidentSchema = new Schema<IIncident>(
  {
    key: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    severity: {
      type: String,
      enum: ["SEV-1", "SEV-2", "SEV-3", "SEV-4"],
      required: true,
    },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    affectedServices: [{ type: String, trim: true }],
    ownerId: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["OPEN", "INVESTIGATING", "MITIGATED", "RESOLVED", "CLOSED"],
      default: "OPEN",
      required: true,
    },
    timeline: { type: [incidentTimelineSchema], default: [] },
    impact: { type: String, trim: true, maxlength: 1000 },
    rootCause: { type: String, trim: true, maxlength: 2000 },
    resolution: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

export const IncidentModel: mongoose.Model<IIncident> =
  (mongoose.models.Incident as mongoose.Model<IIncident>) ||
  mongoose.model<IIncident>("Incident", incidentSchema, "incidents");
