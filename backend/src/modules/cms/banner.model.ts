import mongoose, { Schema, type Document } from "mongoose";

export interface IBanner extends Document {
  title: string;
  imageUrl: string;
  altText: string;
  destinationUrl?: string;
  placement: string;
  displayOrder: number;
  isActive: boolean;
  publishAt?: Date;
  unpublishAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const bannerSchema = new Schema<IBanner>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    imageUrl: { type: String, required: true, trim: true },
    altText: { type: String, required: true, trim: true, maxlength: 180 },
    destinationUrl: { type: String, trim: true, maxlength: 500 },
    placement: { type: String, trim: true, default: "home_hero", maxlength: 60 },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    publishAt: { type: Date },
    unpublishAt: { type: Date },
  },
  { timestamps: true },
);

bannerSchema.index({ isActive: 1, placement: 1, displayOrder: 1 });

export const BannerModel: mongoose.Model<IBanner> =
  (mongoose.models.Banner as mongoose.Model<IBanner>) ||
  mongoose.model<IBanner>("Banner", bannerSchema, "banners");
