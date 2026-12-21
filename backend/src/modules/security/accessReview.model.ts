import mongoose, { Schema, type Document } from "mongoose";

export interface IAccessReview extends Document {
  subjectId: string;
  reviewerId: string;
  rolesReviewed: string[];
  result: "APPROVED" | "REMEDIATION_REQUIRED" | "REVOKED";
  justification: string;
  remediation?: string;
  reviewedAt: Date;
  nextReviewAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const accessReviewSchema = new Schema<IAccessReview>(
  {
    subjectId: { type: String, required: true, trim: true },
    reviewerId: { type: String, required: true, trim: true },
    rolesReviewed: [{ type: String, trim: true, required: true }],
    result: {
      type: String,
      enum: ["APPROVED", "REMEDIATION_REQUIRED", "REVOKED"],
      required: true,
    },
    justification: { type: String, required: true, trim: true, maxlength: 1000 },
    remediation: { type: String, trim: true, maxlength: 1000 },
    reviewedAt: { type: Date, required: true, default: Date.now },
    nextReviewAt: { type: Date, required: true },
  },
  { timestamps: true },
);

accessReviewSchema.index({ subjectId: 1, reviewedAt: -1 });

export const AccessReviewModel: mongoose.Model<IAccessReview> =
  (mongoose.models.AccessReview as mongoose.Model<IAccessReview>) ||
  mongoose.model<IAccessReview>("AccessReview", accessReviewSchema, "accessReviews");
