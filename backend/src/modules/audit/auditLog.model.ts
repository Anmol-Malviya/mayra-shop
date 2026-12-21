import mongoose, { Schema, type Document } from "mongoose";

export interface IAuditLog extends Document {
  actor: string;
  role: string;
  action: string;
  resource: string;
  requestId?: string;
  changes?: Record<string, unknown>;
  reason?: string;
  createdAt: Date;
}

const IMMUTABLE_ERROR_MESSAGE =
  "Audit logs are append-only. Modification and deletion are prohibited for all roles.";

const auditLogSchema = new Schema<IAuditLog>(
  {
    actor: { type: String, required: true, trim: true, immutable: true },
    role: { type: String, required: true, trim: true, immutable: true },
    action: { type: String, required: true, trim: true, immutable: true },
    resource: { type: String, required: true, trim: true, immutable: true },
    requestId: { type: String, trim: true, immutable: true },
    changes: { type: Schema.Types.Mixed, immutable: true },
    reason: { type: String, trim: true, maxlength: 500, immutable: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ resource: 1, createdAt: -1 });

// Enforce append-only semantics at the Mongoose middleware layer.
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
  auditLogSchema.pre(hook, function () {
    throw new Error(IMMUTABLE_ERROR_MESSAGE);
  });
}

auditLogSchema.pre("save", function (next) {
  if (!this.isNew) {
    next(new Error(IMMUTABLE_ERROR_MESSAGE));
    return;
  }
  next();
});

export const AuditLogModel: mongoose.Model<IAuditLog> =
  (mongoose.models.AuditLog as mongoose.Model<IAuditLog>) ||
  mongoose.model<IAuditLog>("AuditLog", auditLogSchema, "auditLogs");
