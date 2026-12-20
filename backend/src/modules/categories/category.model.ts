import mongoose, { Schema, type Document } from "mongoose";

export interface ICategory extends Document {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  parentSlug?: string;
  status: "active" | "inactive";
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, maxlength: 400 },
    imageUrl: { type: String, trim: true },
    parentSlug: { type: String, lowercase: true, trim: true },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const CategoryModel =
  mongoose.models.Category || mongoose.model<ICategory>("Category", categorySchema);
