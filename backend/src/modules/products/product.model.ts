import mongoose, { Schema, type Document } from "mongoose";

export interface IProductImage {
  url: string;
  publicId?: string;
  alt: string;
  isPrimary?: boolean;
  displayOrder?: number;
}

export interface IProductVariant {
  sku: string;
  size: string;
  color: string;
  priceOverride?: number;
  priceOverrideMinor?: number;
  stock: number;
  reservedQuantity: number;
  isActive: boolean;
  imageUrl?: string;
}

export interface IProduct extends Document {
  name: string;
  slug: string;
  brand: string;
  description: string;
  shortDescription?: string;
  sku: string;
  categorySlug: string;
  collectionSlugs: string[];
  images: IProductImage[];
  basePrice: number;
  basePriceMinor?: number;
  salePrice?: number;
  salePriceMinor?: number;
  currency: string;
  variants: IProductVariant[];
  sizes: string[];
  colors: string[];
  fabric?: string;
  careInstructions?: string;
  highlights: string[];
  stock: number;
  reservedQuantity: number;
  lowStockThreshold: number;
  status: "draft" | "published" | "archived";
  featured: boolean;
  isNewArrival: boolean;
  isBestseller: boolean;
  popularity: number;
  publishedAt?: Date;
  showroomOrder?: number;
  taxRate: number;
  tags: string[];
  seo: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    noIndex?: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const variantSchema = new Schema<IProductVariant>(
  {
    sku: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    priceOverride: { type: Number, min: 0 },
    priceOverrideMinor: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: "priceOverrideMinor must be an integer (paise)" },
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    reservedQuantity: { type: Number, required: true, min: 0, default: 0 },
    isActive: { type: Boolean, default: true },
    imageUrl: { type: String, trim: true },
  },
  { _id: false },
);

const imageSchema = new Schema<IProductImage>(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true },
    alt: { type: String, default: "", trim: true },
    isPrimary: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
  },
  { _id: false },
);

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    brand: { type: String, default: "MAYRA ETHNIC", trim: true },
    description: { type: String, required: true, default: "" },
    shortDescription: { type: String, trim: true, maxlength: 300 },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true, index: true },
    categorySlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    collectionSlugs: [{ type: String, lowercase: true, trim: true, index: true }],
    images: [imageSchema],
    basePrice: { type: Number, required: true, min: 0 },
    basePriceMinor: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: "basePriceMinor must be an integer (paise)" },
    },
    salePrice: { type: Number, min: 0 },
    salePriceMinor: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: "salePriceMinor must be an integer (paise)" },
    },
    currency: { type: String, default: "INR", uppercase: true },
    variants: [variantSchema],
    sizes: [{ type: String, trim: true }],
    colors: [{ type: String, trim: true }],
    fabric: { type: String, trim: true, maxlength: 160 },
    careInstructions: { type: String, trim: true, maxlength: 500 },
    highlights: [{ type: String, trim: true, maxlength: 160 }],
    stock: { type: Number, required: true, min: 0, default: 0 },
    reservedQuantity: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
    featured: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isBestseller: { type: Boolean, default: false, index: true },
    popularity: { type: Number, default: 0, min: 0 },
    publishedAt: { type: Date },
    showroomOrder: { type: Number },
    taxRate: { type: Number, default: 12, min: 0, max: 28 },
    tags: [{ type: String, lowercase: true, trim: true }],
    seo: {
      title: { type: String, maxlength: 70 },
      description: { type: String, maxlength: 170 },
      canonicalUrl: { type: String },
      noIndex: { type: Boolean, default: false },
    },
  },
  { timestamps: true },
);

productSchema.index({ status: 1, featured: -1, createdAt: -1 });
productSchema.index({ status: 1, categorySlug: 1, basePrice: 1 });
productSchema.index({ status: 1, isNewArrival: -1, publishedAt: -1 });
productSchema.index({ name: "text", description: "text", tags: "text", sku: "text" });

export const ProductModel = mongoose.models.Product || mongoose.model<IProduct>("Product", productSchema);
