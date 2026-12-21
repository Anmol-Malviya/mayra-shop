import "dotenv/config";
import mongoose from "mongoose";
import { CategoryModel } from "../modules/categories/category.model.js";
import { CollectionModel } from "../modules/collections/collection.model.js";
import { ProductModel } from "../modules/products/product.model.js";

const categories = [
  { name: "Kurtas", slug: "kurtas", description: "Handcrafted silk and cotton kurtas.", status: "active", displayOrder: 1 },
  { name: "Sherwanis", slug: "sherwanis", description: "Regal wedding and ceremonial sherwanis.", status: "active", displayOrder: 2 },
  { name: "Nehru Jackets", slug: "nehru-jackets", description: "Tailored Bandi and Nehru jackets.", status: "active", displayOrder: 3 },
  { name: "Indo-Western", slug: "indo-western", description: "Modern silhouettes rooted in Indian craft.", status: "active", displayOrder: 4 },
];

const collections = [
  { name: "Festive 2026", slug: "festive-2026", description: "Vibrant festive edits for celebrations.", featured: true, status: "active", displayOrder: 1 },
  {
    name: "Royal Wedding",
    slug: "royal-wedding",
    description: "Heirloom embroidery for wedding ceremonies.",
    imageUrl:
      "https://res.cloudinary.com/rbxeal7i/image/upload/v1797865716/mayra-ethnic/products/ivory-royal-crest-sherwani/front.jpg",
    featured: true,
    status: "active",
    displayOrder: 2,
  },
  { name: "Everyday Linen", slug: "everyday-linen", description: "Breathable linen essentials for daytime wear.", featured: false, status: "active", displayOrder: 3 },
];

const products = [
  {
    name: "Aarav Saffron Silk Kurta Set",
    slug: "aarav-saffron-silk-kurta-set",
    brand: "MAYRA ETHNIC",
    description: "Pure Chanderi silk kurta in warm saffron with delicate tonal embroidery and matching churidar.",
    shortDescription: "Chanderi silk festive kurta set.",
    sku: "MYR-KRT-001",
    categorySlug: "kurtas",
    collectionSlugs: ["festive-2026"],
    images: [{ url: "/mens-kurta-saffron.jpg", alt: "Aarav Saffron Silk Kurta Set", isPrimary: true, displayOrder: 1 }],
    basePrice: 3499,
    salePrice: 2999,
    currency: "INR",
    variants: [
      { sku: "MYR-KRT-001-M-SAF", size: "M", color: "Saffron", stock: 12, reservedQuantity: 0, isActive: true },
      { sku: "MYR-KRT-001-L-SAF", size: "L", color: "Saffron", stock: 15, reservedQuantity: 0, isActive: true },
      { sku: "MYR-KRT-001-XL-SAF", size: "XL", color: "Saffron", stock: 8, reservedQuantity: 0, isActive: true },
    ],
    sizes: ["M", "L", "XL"],
    colors: ["Saffron"],
    fabric: "Chanderi Silk",
    careInstructions: "Dry clean only",
    highlights: ["Breathable silk blend", "Hand-finished placket", "Includes matching churidar"],
    stock: 35,
    reservedQuantity: 0,
    lowStockThreshold: 5,
    status: "published",
    featured: true,
    isNewArrival: true,
    isBestseller: true,
    popularity: 95,
    publishedAt: new Date(),
    showroomOrder: 1,
    taxRate: 12,
    tags: ["festive", "silk", "kurta"],
    seo: { title: "Aarav Saffron Silk Kurta Set | MAYRA ETHNIC" },
  },
  {
    name: "Vihaan Ivory Zari Sherwani",
    slug: "vihaan-ivory-zari-sherwani",
    brand: "MAYRA ETHNIC",
    description: "Structured raw silk sherwani adorned with subtle ivory zari motifs for weddings and receptions.",
    shortDescription: "Embroidered raw silk wedding sherwani.",
    sku: "MYR-SHW-002",
    categorySlug: "sherwanis",
    collectionSlugs: ["royal-wedding"],
    images: [{ url: "/mens-sherwani-ivory.jpg", alt: "Vihaan Ivory Zari Sherwani", isPrimary: true, displayOrder: 1 }],
    basePrice: 14999,
    salePrice: 12999,
    currency: "INR",
    variants: [
      { sku: "MYR-SHW-002-M-IVR", size: "M", color: "Ivory", stock: 6, reservedQuantity: 0, isActive: true },
      { sku: "MYR-SHW-002-L-IVR", size: "L", color: "Ivory", stock: 6, reservedQuantity: 0, isActive: true },
    ],
    sizes: ["M", "L"],
    colors: ["Ivory"],
    fabric: "Raw Silk",
    careInstructions: "Dry clean only",
    highlights: ["Zari hand embroidery", "Bespoke mandarin collar", "Satin inner lining"],
    stock: 12,
    reservedQuantity: 0,
    lowStockThreshold: 3,
    status: "published",
    featured: true,
    isNewArrival: true,
    isBestseller: false,
    popularity: 88,
    publishedAt: new Date(),
    showroomOrder: 2,
    taxRate: 12,
    tags: ["wedding", "sherwani", "ivory"],
    seo: { title: "Vihaan Ivory Zari Sherwani | MAYRA ETHNIC" },
  },
  {
    name: "Kabir Charcoal Bandi Jacket",
    slug: "kabir-charcoal-bandi-jacket",
    brand: "MAYRA ETHNIC",
    description: "Tailored matte charcoal Nehru jacket crafted in textured linen-silk blend for effortless layering.",
    shortDescription: "Textured linen-silk Nehru jacket.",
    sku: "MYR-NHJ-003",
    categorySlug: "nehru-jackets",
    collectionSlugs: ["festive-2026", "everyday-linen"],
    images: [{ url: "/mens-nehru-charcoal.jpg", alt: "Kabir Charcoal Bandi Jacket", isPrimary: true, displayOrder: 1 }],
    basePrice: 4499,
    currency: "INR",
    variants: [
      { sku: "MYR-NHJ-003-M-CHR", size: "M", color: "Charcoal", stock: 10, reservedQuantity: 0, isActive: true },
      { sku: "MYR-NHJ-003-L-CHR", size: "L", color: "Charcoal", stock: 10, reservedQuantity: 0, isActive: true },
      { sku: "MYR-NHJ-003-XL-CHR", size: "XL", color: "Charcoal", stock: 5, reservedQuantity: 0, isActive: true },
    ],
    sizes: ["M", "L", "XL"],
    colors: ["Charcoal"],
    fabric: "Linen Silk",
    careInstructions: "Dry clean recommended",
    highlights: ["Welt chest pocket", "Matte horn buttons", "Structured fit"],
    stock: 25,
    reservedQuantity: 0,
    lowStockThreshold: 4,
    status: "published",
    featured: true,
    isNewArrival: false,
    isBestseller: true,
    popularity: 82,
    publishedAt: new Date(),
    showroomOrder: 3,
    taxRate: 12,
    tags: ["jacket", "nehru", "charcoal"],
    seo: { title: "Kabir Charcoal Bandi Jacket | MAYRA ETHNIC" },
  },
  {
    name: "Ivory Royal Crest Sherwani",
    slug: "ivory-royal-crest-sherwani",
    brand: "MAYRA ETHNIC",
    description:
      "Regal ivory ceremonial sherwani featuring an antique gold-embroidered mandarin collar, ornate crest pocket motif, tonal tailored trousers, and a matching zari-bordered shawl dupatta.",
    shortDescription: "Ivory crest-embroidered sherwani set with matching dupatta.",
    sku: "MYR-SHW-004",
    categorySlug: "sherwanis",
    collectionSlugs: ["royal-wedding"],
    images: [
      {
        url: "https://res.cloudinary.com/rbxeal7i/image/upload/v1797865716/mayra-ethnic/products/ivory-royal-crest-sherwani/front.jpg",
        publicId: "mayra-ethnic/products/ivory-royal-crest-sherwani/front",
        alt: "Ivory Royal Crest Sherwani with embroidered shawl — front view",
        isPrimary: true,
        displayOrder: 1,
      },
      {
        url: "https://res.cloudinary.com/rbxeal7i/image/upload/v1797865717/mayra-ethnic/products/ivory-royal-crest-sherwani/editorial-pose.jpg",
        publicId: "mayra-ethnic/products/ivory-royal-crest-sherwani/editorial-pose",
        alt: "Ivory Royal Crest Sherwani with embroidered shawl — editorial pose",
        isPrimary: false,
        displayOrder: 2,
      },
      {
        url: "https://res.cloudinary.com/rbxeal7i/image/upload/v1797875717/mayra-ethnic/products/ivory-royal-crest-sherwani/back.jpg",
        publicId: "mayra-ethnic/products/ivory-royal-crest-sherwani/back",
        alt: "Ivory Royal Crest Sherwani with embroidered shawl — back view",
        isPrimary: false,
        displayOrder: 3,
      },
    ],
    basePrice: 14999,
    salePrice: 12999,
    currency: "INR",
    variants: [
      {
        sku: "MYR-SHW-004-M-IVR",
        size: "M",
        color: "Ivory",
        stock: 6,
        reservedQuantity: 0,
        isActive: true,
        imageUrl:
          "https://res.cloudinary.com/rbxeal7i/image/upload/v1797865716/mayra-ethnic/products/ivory-royal-crest-sherwani/front.jpg",
      },
      {
        sku: "MYR-SHW-004-L-IVR",
        size: "L",
        color: "Ivory",
        stock: 6,
        reservedQuantity: 0,
        isActive: true,
        imageUrl:
          "https://res.cloudinary.com/rbxeal7i/image/upload/v1797865716/mayra-ethnic/products/ivory-royal-crest-sherwani/front.jpg",
      },
      {
        sku: "MYR-SHW-004-XL-IVR",
        size: "XL",
        color: "Ivory",
        stock: 4,
        reservedQuantity: 0,
        isActive: true,
        imageUrl:
          "https://res.cloudinary.com/rbxeal7i/image/upload/v1797865716/mayra-ethnic/products/ivory-royal-crest-sherwani/front.jpg",
      },
    ],
    sizes: ["M", "L", "XL"],
    colors: ["Ivory"],
    fabric: "Silk Blend",
    careInstructions: "Dry clean only",
    highlights: [
      "Ornate gold-embroidered chest crest & mandarin collar",
      "Matching zari-bordered dupatta included",
      "Tailored ivory trousers & antique gold buttons",
    ],
    stock: 16,
    reservedQuantity: 0,
    lowStockThreshold: 3,
    status: "published",
    featured: true,
    isNewArrival: true,
    isBestseller: false,
    popularity: 92,
    publishedAt: new Date(),
    showroomOrder: 4,
    taxRate: 12,
    tags: ["wedding", "sherwani", "ivory", "dupatta", "crest"],
    seo: {
      title: "Ivory Royal Crest Sherwani | MAYRA ETHNIC",
      description:
        "Ivory crest-embroidered ceremonial sherwani with matching zari-bordered dupatta and tailored trousers.",
    },
  },
];

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set in backend/.env");
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  for (const cat of categories) {
    await CategoryModel.updateOne({ slug: cat.slug }, { $set: cat }, { upsert: true });
  }
  for (const col of collections) {
    await CollectionModel.updateOne({ slug: col.slug }, { $set: col }, { upsert: true });
  }
  for (const prod of products) {
    await ProductModel.updateOne({ slug: prod.slug }, { $set: prod }, { upsert: true });
  }

  console.log(`Seeded ${categories.length} categories, ${collections.length} collections, ${products.length} products.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
