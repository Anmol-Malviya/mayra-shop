import mongoose, { Schema, type Document } from "mongoose";

export interface ICartItem {
  _id?: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  size: string;
  color: string;
  quantity: number;
  unitPriceSnapshot: number;
}

export interface ICart extends Document {
  userId?: string;
  guestSessionId?: string;
  items: ICartItem[];
  couponCode?: string;
  mergedAt?: Date;
  mergedIntoUserId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const cartItemSchema = new Schema<ICartItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantSku: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1, max: 20 },
    unitPriceSnapshot: { type: Number, required: true, min: 0 },
  },
  { _id: true },
);

const cartSchema = new Schema<ICart>(
  {
    userId: { type: String, index: true, sparse: true },
    guestSessionId: { type: String, index: true, sparse: true },
    items: [cartItemSchema],
    couponCode: { type: String, uppercase: true, trim: true },
    mergedAt: { type: Date },
    mergedIntoUserId: { type: String },
  },
  { timestamps: true },
);

cartSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { userId: { $type: "string" } } },
);
cartSchema.index(
  { guestSessionId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      guestSessionId: { $type: "string" },
      mergedAt: { $exists: false },
    },
  },
);

export const CartModel = mongoose.models.Cart || mongoose.model<ICart>("Cart", cartSchema);
