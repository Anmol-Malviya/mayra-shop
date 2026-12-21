import mongoose, { Schema, type Document } from "mongoose";

export type ContentPageStatus = "draft" | "published" | "archived";

export interface IContentPage extends Document {
  title: string;
  slug: string;
  content: string;
  status: ContentPageStatus;
  seo: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    noIndex?: boolean;
  };
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const contentPageSchema = new Schema<IContentPage>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    content: { type: String, default: "" },
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
    seo: {
      title: { type: String, maxlength: 70 },
      description: { type: String, maxlength: 170 },
      canonicalUrl: { type: String },
      noIndex: { type: Boolean, default: false },
    },
    publishedAt: { type: Date },
  },
  { timestamps: true },
);

export const ContentPageModel: mongoose.Model<IContentPage> =
  (mongoose.models.ContentPage as mongoose.Model<IContentPage>) ||
  mongoose.model<IContentPage>("ContentPage", contentPageSchema, "contentPages");
