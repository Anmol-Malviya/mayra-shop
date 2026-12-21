import mongoose, { Schema, type Document } from "mongoose";

export interface ICategory extends Document {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  parentSlug?: string;
  parentId?: mongoose.Types.ObjectId | null;
  status: "active" | "inactive";
  displayOrder: number;
  seo?: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    noIndex?: boolean;
  };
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
    parentId: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    displayOrder: { type: Number, default: 0 },
    seo: {
      title: { type: String, maxlength: 70 },
      description: { type: String, maxlength: 170 },
      canonicalUrl: { type: String },
      noIndex: { type: Boolean, default: false },
    },
  },
  { timestamps: true },
);

export const CategoryModel: mongoose.Model<ICategory> =
  (mongoose.models.Category as mongoose.Model<ICategory>) ||
  mongoose.model<ICategory>("Category", categorySchema);
