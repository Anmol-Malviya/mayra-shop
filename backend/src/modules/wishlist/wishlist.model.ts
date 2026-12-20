import mongoose, { Schema, type Document } from "mongoose";

export interface IWishlist extends Document {
  userId: string;
  productIds: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const wishlistSchema = new Schema<IWishlist>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    productIds: [{ type: Schema.Types.ObjectId, ref: "Product" }],
  },
  { timestamps: true },
);

export const WishlistModel =
  mongoose.models.Wishlist || mongoose.model<IWishlist>("Wishlist", wishlistSchema);
