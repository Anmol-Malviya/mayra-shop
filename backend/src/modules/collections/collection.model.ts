import mongoose, { Schema, type Document } from "mongoose";

export interface ICollection extends Document {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  productIds?: mongoose.Types.ObjectId[];
  featured: boolean;
  status: "active" | "inactive";
  publishAt?: Date;
  unpublishAt?: Date;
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

const collectionSchema = new Schema<ICollection>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, maxlength: 500 },
    imageUrl: { type: String, trim: true },
    productIds: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    publishAt: { type: Date },
    unpublishAt: { type: Date },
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

export const CollectionModel: mongoose.Model<ICollection> =
  (mongoose.models.Collection as mongoose.Model<ICollection>) ||
  mongoose.model<ICollection>("Collection", collectionSchema);
