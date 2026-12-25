import "dotenv/config";
import mongoose from "mongoose";
import { CategoryModel } from "../modules/categories/category.model.js";
import { CollectionModel } from "../modules/collections/collection.model.js";
import { ProductModel } from "../modules/products/product.model.js";

const categories = [
  {
    name: "Kurta Cord Set",
    slug: "kurta-cord-set",
    description: "Refined embroidered silk and cotton kurta co-ord sets for festive occasions.",
    status: "active",
    displayOrder: 1,
  },
  {
    name: "Open Jodhpuri",
    slug: "open-jodhpuri",
    description: "Structured open-front Jodhpuri jackets layered over silk kurtas and tailored trousers.",
    status: "active",
    displayOrder: 2,
  },
  {
    name: "Bandgala",
    slug: "bandgala",
    description: "Regal buttoned Bandgala suits crafted in raw silk and luxury blends.",
    status: "active",
    displayOrder: 3,
  },
  {
    name: "Indo Western",
    slug: "indo-western",
    description: "Modern asymmetrical silhouettes rooted in heritage Indian craftsmanship.",
    status: "active",
    displayOrder: 4,
  },
  {
    name: "Blazer",
    slug: "blazer",
    description: "Tailored double-breasted and structured blazers for sharp evening dressing.",
    status: "active",
    displayOrder: 5,
  },
  {
    name: "Tuxedo",
    slug: "tuxedo",
    description: "Classic black-tie velvet and satin-lapel tuxedos for formal celebrations.",
    status: "active",
    displayOrder: 6,
  },
];

const collections = [
  {
    name: "Festive 2026",
    slug: "festive-2026",
    description: "Handcrafted festive edits for weddings, sangeets, and celebrations.",
    imageUrl:
      "https://res.cloudinary.com/lfnjcqf9/image/upload/v1798197286/mayra-ethnic/products/ivory-sage-kurta-cord-set/front.jpg",
    featured: true,
    status: "active",
    displayOrder: 1,
  },
  {
    name: "Royal Wedding",
    slug: "royal-wedding",
    description: "Heirloom embroidery and regal silhouettes for wedding ceremonies.",
    imageUrl:
      "https://res.cloudinary.com/lfnjcqf9/image/upload/v1798197288/mayra-ethnic/products/emerald-royal-bandgala-suit/front.jpg",
    featured: true,
    status: "active",
    displayOrder: 2,
  },
  {
    name: "Black Tie Edit",
    slug: "black-tie-edit",
    description: "Sharp tailored blazers and velvet tuxedos for cocktail nights and receptions.",
    imageUrl:
      "https://res.cloudinary.com/lfnjcqf9/image/upload/v1798197292/mayra-ethnic/products/obsidian-velvet-tuxedo/front.jpg",
    featured: true,
    status: "active",
    displayOrder: 3,
  },
];

const products = [
  {
    name: "Ivory Sage Kurta Cord Set",
    slug: "ivory-sage-kurta-cord-set",
    brand: "MAYRA ETHNIC",
    description:
      "Tailored ivory silk kurta adorned with delicate sage green floral embroidery, paired with matching straight-cut trousers for effortless festive elegance.",
    shortDescription: "Embroidered ivory silk kurta co-ord set.",
    sku: "MYR-KCS-001",
    categorySlug: "kurta-cord-set",
    collectionSlugs: ["festive-2026"],
    images: [
      {
        url: "https://res.cloudinary.com/lfnjcqf9/image/upload/v1798197286/mayra-ethnic/products/ivory-sage-kurta-cord-set/front.jpg",
        alt: "Ivory Sage Kurta Cord Set",
        isPrimary: true,
        displayOrder: 1,
      },
    ],
    basePrice: 5999,
    salePrice: 4999,
    currency: "INR",
    variants: [
      { sku: "MYR-KCS-001-S-IVR", size: "S", color: "Ivory Sage", stock: 8, reservedQuantity: 0, isActive: true },
      { sku: "MYR-KCS-001-M-IVR", size: "M", color: "Ivory Sage", stock: 12, reservedQuantity: 0, isActive: true },
      { sku: "MYR-KCS-001-L-IVR", size: "L", color: "Ivory Sage", stock: 15, reservedQuantity: 0, isActive: true },
      { sku: "MYR-KCS-001-XL-IVR", size: "XL", color: "Ivory Sage", stock: 10, reservedQuantity: 0, isActive: true },
    ],
    sizes: ["S", "M", "L", "XL"],
    colors: ["Ivory Sage"],
    fabric: "Chanderi Silk",
    careInstructions: "Dry clean only",
    highlights: ["Tonal sage floral embroidery", "Breathable silk blend", "Includes matching straight-cut trousers"],
    stock: 45,
    reservedQuantity: 0,
    lowStockThreshold: 5,
    status: "published",
    featured: true,
    isNewArrival: true,
    isBestseller: true,
    popularity: 96,
    publishedAt: new Date(),
    showroomOrder: 1,
    taxRate: 12,
    tags: ["kurta cord set", "festive", "ivory", "silk"],
    seo: { title: "Ivory Sage Kurta Cord Set | MAYRA ETHNIC" },
  },
  {
    name: "Royal Midnight Open Jodhpuri",
    slug: "royal-midnight-open-jodhpuri",
    brand: "MAYRA ETHNIC",
    description:
      "Structured royal midnight-blue embroidered open Jodhpuri jacket layered over an ivory silk kurta and slim-fit tailored trousers.",
    shortDescription: "Embroidered midnight-blue open Jodhpuri set.",
    sku: "MYR-OJD-002",
    categorySlug: "open-jodhpuri",
    collectionSlugs: ["royal-wedding", "festive-2026"],
    images: [
      {
        url: "https://res.cloudinary.com/lfnjcqf9/image/upload/v1798197287/mayra-ethnic/products/royal-midnight-open-jodhpuri/front.jpg",
        alt: "Royal Midnight Open Jodhpuri",
        isPrimary: true,
        displayOrder: 1,
      },
    ],
    basePrice: 12999,
    salePrice: 10999,
    currency: "INR",
    variants: [
      { sku: "MYR-OJD-002-S-BLU", size: "S", color: "Midnight Blue", stock: 6, reservedQuantity: 0, isActive: true },
      { sku: "MYR-OJD-002-M-BLU", size: "M", color: "Midnight Blue", stock: 10, reservedQuantity: 0, isActive: true },
      { sku: "MYR-OJD-002-L-BLU", size: "L", color: "Midnight Blue", stock: 10, reservedQuantity: 0, isActive: true },
      { sku: "MYR-OJD-002-XL-BLU", size: "XL", color: "Midnight Blue", stock: 6, reservedQuantity: 0, isActive: true },
    ],
    sizes: ["S", "M", "L", "XL"],
    colors: ["Midnight Blue"],
    fabric: "Raw Silk",
    careInstructions: "Dry clean only",
    highlights: ["Open-front structured silhouette", "Includes ivory inner kurta and trousers", "Hand-finished embroidery"],
    stock: 32,
    reservedQuantity: 0,
    lowStockThreshold: 4,
    status: "published",
    featured: true,
    isNewArrival: true,
    isBestseller: false,
    popularity: 92,
    publishedAt: new Date(),
    showroomOrder: 2,
    taxRate: 12,
    tags: ["open jodhpuri", "wedding", "midnight blue", "silk"],
    seo: { title: "Royal Midnight Open Jodhpuri | MAYRA ETHNIC" },
  },
  {
    name: "Emerald Royal Bandgala Suit",
    slug: "emerald-royal-bandgala-suit",
    brand: "MAYRA ETHNIC",
    description:
      "Regal deep emerald green raw silk buttoned Bandgala jacket accented with antique gold buttons and pocket square, paired with tailored cream trousers.",
    shortDescription: "Emerald raw silk Bandgala suit.",
    sku: "MYR-BDG-003",
    categorySlug: "bandgala",
    collectionSlugs: ["royal-wedding"],
    images: [
      {
        url: "https://res.cloudinary.com/lfnjcqf9/image/upload/v1798197288/mayra-ethnic/products/emerald-royal-bandgala-suit/front.jpg",
        alt: "Emerald Royal Bandgala Suit",
        isPrimary: true,
        displayOrder: 1,
      },
    ],
    basePrice: 13999,
    salePrice: 11999,
    currency: "INR",
    variants: [
      { sku: "MYR-BDG-003-M-EMR", size: "M", color: "Emerald Green", stock: 8, reservedQuantity: 0, isActive: true },
      { sku: "MYR-BDG-003-L-EMR", size: "L", color: "Emerald Green", stock: 10, reservedQuantity: 0, isActive: true },
      { sku: "MYR-BDG-003-XL-EMR", size: "XL", color: "Emerald Green", stock: 6, reservedQuantity: 0, isActive: true },
    ],
    sizes: ["M", "L", "XL"],
    colors: ["Emerald Green"],
    fabric: "Raw Silk",
    careInstructions: "Dry clean only",
    highlights: ["Antique gold crest buttons", "Structured mandarin collar", "Paired with tailored cream trousers"],
    stock: 24,
    reservedQuantity: 0,
    lowStockThreshold: 4,
    status: "published",
    featured: true,
    isNewArrival: true,
    isBestseller: true,
    popularity: 95,
    publishedAt: new Date(),
    showroomOrder: 3,
    taxRate: 12,
    tags: ["bandgala", "wedding", "emerald", "royal"],
    seo: { title: "Emerald Royal Bandgala Suit | MAYRA ETHNIC" },
  },
  {
    name: "Champagne Brocade Indo-Western",
    slug: "champagne-brocade-indo-western",
    brand: "MAYRA ETHNIC",
    description:
      "Asymmetrical champagne-gold and ivory textured brocade Indo-Western achkan jacket with subtle floral embroidery and layered draped front detail.",
    shortDescription: "Asymmetrical brocade Indo-Western ensemble.",
    sku: "MYR-IND-004",
    categorySlug: "indo-western",
    collectionSlugs: ["royal-wedding", "festive-2026"],
    images: [
      {
        url: "https://res.cloudinary.com/lfnjcqf9/image/upload/v1798197289/mayra-ethnic/products/champagne-brocade-indo-western/front.jpg",
        alt: "Champagne Brocade Indo-Western",
        isPrimary: true,
        displayOrder: 1,
      },
    ],
    basePrice: 14999,
    salePrice: 12999,
    currency: "INR",
    variants: [
      { sku: "MYR-IND-004-S-CHP", size: "S", color: "Champagne Ivory", stock: 5, reservedQuantity: 0, isActive: true },
      { sku: "MYR-IND-004-M-CHP", size: "M", color: "Champagne Ivory", stock: 9, reservedQuantity: 0, isActive: true },
      { sku: "MYR-IND-004-L-CHP", size: "L", color: "Champagne Ivory", stock: 9, reservedQuantity: 0, isActive: true },
      { sku: "MYR-IND-004-XL-CHP", size: "XL", color: "Champagne Ivory", stock: 5, reservedQuantity: 0, isActive: true },
    ],
    sizes: ["S", "M", "L", "XL"],
    colors: ["Champagne Ivory"],
    fabric: "Banarasi Brocade Silk",
    careInstructions: "Dry clean only",
    highlights: ["Asymmetrical layered drape", "Subtle metallic floral weave", "Includes tailored ivory trousers"],
    stock: 28,
    reservedQuantity: 0,
    lowStockThreshold: 4,
    status: "published",
    featured: true,
    isNewArrival: true,
    isBestseller: true,
    popularity: 94,
    publishedAt: new Date(),
    showroomOrder: 4,
    taxRate: 12,
    tags: ["indo western", "brocade", "champagne", "wedding"],
    seo: { title: "Champagne Brocade Indo-Western | MAYRA ETHNIC" },
  },
  {
    name: "Charcoal Double-Breasted Blazer",
    slug: "charcoal-double-breasted-blazer",
    brand: "MAYRA ETHNIC",
    description:
      "Tailored charcoal wool-silk double-breasted blazer with sharp peak lapels, structured shoulders, and matching slim trousers.",
    shortDescription: "Wool-silk double-breasted peak-lapel blazer.",
    sku: "MYR-BLZ-005",
    categorySlug: "blazer",
    collectionSlugs: ["black-tie-edit"],
    images: [
      {
        url: "https://res.cloudinary.com/lfnjcqf9/image/upload/v1798197290/mayra-ethnic/products/charcoal-double-breasted-blazer/front.jpg",
        alt: "Charcoal Double-Breasted Blazer",
        isPrimary: true,
        displayOrder: 1,
      },
    ],
    basePrice: 10999,
    salePrice: 9499,
    currency: "INR",
    variants: [
      { sku: "MYR-BLZ-005-M-CHR", size: "M", color: "Charcoal", stock: 10, reservedQuantity: 0, isActive: true },
      { sku: "MYR-BLZ-005-L-CHR", size: "L", color: "Charcoal", stock: 12, reservedQuantity: 0, isActive: true },
      { sku: "MYR-BLZ-005-XL-CHR", size: "XL", color: "Charcoal", stock: 8, reservedQuantity: 0, isActive: true },
    ],
    sizes: ["M", "L", "XL"],
    colors: ["Charcoal"],
    fabric: "Wool Silk Blend",
    careInstructions: "Dry clean only",
    highlights: ["Double-breasted peak lapels", "Full satin inner lining", "Tailored modern silhouette"],
    stock: 30,
    reservedQuantity: 0,
    lowStockThreshold: 5,
    status: "published",
    featured: true,
    isNewArrival: true,
    isBestseller: false,
    popularity: 90,
    publishedAt: new Date(),
    showroomOrder: 5,
    taxRate: 12,
    tags: ["blazer", "charcoal", "formal", "double breasted"],
    seo: { title: "Charcoal Double-Breasted Blazer | MAYRA ETHNIC" },
  },
  {
    name: "Obsidian Velvet Tuxedo",
    slug: "obsidian-velvet-tuxedo",
    brand: "MAYRA ETHNIC",
    description:
      "Classic black-tie jet black velvet shawl-lapel tuxedo crafted for receptions and gala evenings, paired with tailored black satin-stripe trousers.",
    shortDescription: "Jet black velvet shawl-lapel tuxedo.",
    sku: "MYR-TUX-006",
    categorySlug: "tuxedo",
    collectionSlugs: ["black-tie-edit", "royal-wedding"],
    images: [
      {
        url: "https://res.cloudinary.com/lfnjcqf9/image/upload/v1798197292/mayra-ethnic/products/obsidian-velvet-tuxedo/front.jpg",
        alt: "Obsidian Velvet Tuxedo",
        isPrimary: true,
        displayOrder: 1,
      },
    ],
    basePrice: 16999,
    salePrice: 14999,
    currency: "INR",
    variants: [
      { sku: "MYR-TUX-006-S-BLK", size: "S", color: "Jet Black", stock: 4, reservedQuantity: 0, isActive: true },
      { sku: "MYR-TUX-006-M-BLK", size: "M", color: "Jet Black", stock: 8, reservedQuantity: 0, isActive: true },
      { sku: "MYR-TUX-006-L-BLK", size: "L", color: "Jet Black", stock: 8, reservedQuantity: 0, isActive: true },
      { sku: "MYR-TUX-006-XL-BLK", size: "XL", color: "Jet Black", stock: 5, reservedQuantity: 0, isActive: true },
    ],
    sizes: ["S", "M", "L", "XL"],
    colors: ["Jet Black"],
    fabric: "Premium Micro Velvet",
    careInstructions: "Dry clean only",
    highlights: ["Satin shawl lapel", "Covered tuxedo buttons", "Includes tailored black trousers"],
    stock: 25,
    reservedQuantity: 0,
    lowStockThreshold: 3,
    status: "published",
    featured: true,
    isNewArrival: true,
    isBestseller: true,
    popularity: 98,
    publishedAt: new Date(),
    showroomOrder: 6,
    taxRate: 12,
    tags: ["tuxedo", "black tie", "velvet", "reception"],
    seo: { title: "Obsidian Velvet Tuxedo | MAYRA ETHNIC" },
  },
];

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set in backend/.env");
  }

  await mongoose.connect(uri);
  process.stdout.write("Connected to MongoDB\n");

  for (const cat of categories) {
    await CategoryModel.updateOne({ slug: cat.slug }, { $set: cat }, { upsert: true });
  }
  for (const col of collections) {
    await CollectionModel.updateOne({ slug: col.slug }, { $set: col }, { upsert: true });
  }
  for (const prod of products) {
    await ProductModel.updateOne({ slug: prod.slug }, { $set: prod }, { upsert: true });
  }

  process.stdout.write(
    `Seeded ${categories.length} categories, ${collections.length} collections, ${products.length} products.\n`
  );
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
