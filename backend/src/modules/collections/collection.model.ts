import mongoose, { Schema, type Document } from "mongoose";

export interface ICollection extends Document {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  featured: boolean;
  status: "active" | "inactive";
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const collectionSchema = new Schema<ICollection>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, maxlength: 500 },
    imageUrl: { type: String, trim: true },
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const CollectionModel =
  mongoose.models.Collection || mongoose.model<ICollection>("Collection", collectionSchema);
