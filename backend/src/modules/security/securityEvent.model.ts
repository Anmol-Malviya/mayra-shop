import mongoose, { Schema, type Document } from "mongoose";

export type SecurityEventCategory =
  | "failed_login"
  | "unauthorized_request"
  | "permission_denied"
  | "role_change"
  | "invalid_webhook_signature"
  | "rate_limit_violation";

export type SecurityEventSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface ISecurityEvent extends Document {
  eventKey: string;
  category: SecurityEventCategory;
  severity: SecurityEventSeverity;
  service: string;
  actorId?: string;
  requestId?: string;
  resource?: string;
  metadata?: Record<string, unknown>;
  reviewState: "OPEN" | "REVIEWED" | "DISMISSED";
  createdAt: Date;
}

const IMMUTABLE_ERROR_MESSAGE =
  "Security events are append-only. Modification and deletion are prohibited for all roles.";

const securityEventSchema = new Schema<ISecurityEvent>(
  {
    eventKey: { type: String, required: true, unique: true, trim: true, immutable: true },
    category: {
      type: String,
      required: true,
      enum: [
        "failed_login",
        "unauthorized_request",
        "permission_denied",
        "role_change",
        "invalid_webhook_signature",
        "rate_limit_violation",
      ],
      immutable: true,
    },
    severity: {
      type: String,
      required: true,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      default: "MEDIUM",
      immutable: true,
    },
    service: { type: String, required: true, default: "backend-api", trim: true, immutable: true },
    actorId: { type: String, trim: true, immutable: true },
    requestId: { type: String, trim: true, immutable: true },
    resource: { type: String, trim: true, immutable: true },
    metadata: { type: Schema.Types.Mixed, immutable: true },
    reviewState: {
      type: String,
      enum: ["OPEN", "REVIEWED", "DISMISSED"],
      default: "OPEN",
      immutable: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

securityEventSchema.index({ severity: 1, createdAt: -1 });

const blockedMutations = [
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "replaceOne",
  "findOneAndReplace",
  "deleteOne",
  "deleteMany",
  "findOneAndDelete",
] as const;

for (const hook of blockedMutations) {
  securityEventSchema.pre(hook, function () {
    throw new Error(IMMUTABLE_ERROR_MESSAGE);
  });
}

securityEventSchema.pre("save", function (next) {
  if (!this.isNew) {
    next(new Error(IMMUTABLE_ERROR_MESSAGE));
    return;
  }
  next();
});

export const SecurityEventModel: mongoose.Model<ISecurityEvent> =
  (mongoose.models.SecurityEvent as mongoose.Model<ISecurityEvent>) ||
  mongoose.model<ISecurityEvent>("SecurityEvent", securityEventSchema, "securityEvents");
