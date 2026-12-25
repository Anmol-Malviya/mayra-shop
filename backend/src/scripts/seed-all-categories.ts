import "dotenv/config";
import mongoose from "mongoose";
import { ProductModel } from "../modules/products/product.model.js";

type SeedProduct = {
  name: string;
  slug: string;
  sku: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  basePrice: number;
  salePrice?: number;
  color: string;
  sizes: string[];
  fabric: string;
  careInstructions: string;
  highlights: string[];
  tags: string[];
  featured?: boolean;
  isNewArrival?: boolean;
  isBestseller?: boolean;
  seo: {
    title: string;
    description: string;
    noIndex: boolean;
  };
};

const toPaise = (rupees: number) => Math.round(rupees * 100);

const DEFAULT_SIZES = ["S", "M", "L", "XL"];
const PANT_SIZES = ["30", "32", "34", "36"];

const products: SeedProduct[] = [
  // 1. Kurta (kurta)
  {
    name: "Ivory Chanderi Silk Embroidered Men's Kurta",
    slug: "ivory-chanderi-silk-embroidered-mens-kurta",
    sku: "MYR-KRT-001",
    categorySlug: "kurta",
    shortDescription: "Breathable ivory Chanderi silk kurta with tonal resham embroidery for festive wear.",
    description:
      "Elevate your festive wardrobe with this Ivory Chanderi Silk Embroidered Men's Kurta by Mayra Ethnic. Crafted from lightweight, breathable Chanderi silk, it features delicate tonal resham embroidery along the mandarin collar and placket. Tailored in a regular straight fit, this versatile kurta pairs effortlessly with churidars, aligarhis, or tailored trousers for weddings, pujas, and festive gatherings.",
    basePrice: 3999,
    salePrice: 3299,
    color: "Ivory",
    sizes: DEFAULT_SIZES,
    fabric: "Chanderi Silk Blend",
    careInstructions: "Dry clean only. Steam iron on low heat from reverse side.",
    highlights: [
      "Tonal resham embroidery on placket and collar",
      "Breathable Chanderi silk blend fabric",
      "Classic mandarin collar with concealed buttons",
      "Regular straight fit ideal for festive occasions",
    ],
    tags: ["mens kurta", "ivory kurta", "chanderi silk kurta", "festive kurta", "wedding kurta"],
    featured: true,
    isNewArrival: true,
    seo: {
      title: "Ivory Chanderi Silk Embroidered Men's Kurta | MAYRA ETHNIC",
      description:
        "Shop our Ivory Chanderi Silk Embroidered Men's Kurta. Lightweight festive ethnic wear with tonal resham work, mandarin collar & straight fit for weddings.",
      noIndex: false,
    },
  },
  {
    name: "Midnight Navy Cotton Linen Straight Kurta",
    slug: "midnight-navy-cotton-linen-straight-kurta",
    sku: "MYR-KRT-002",
    categorySlug: "kurta",
    shortDescription: "Tailored midnight navy cotton linen kurta designed for all-day festive comfort.",
    description:
      "A timeless wardrobe essential, the Midnight Navy Cotton Linen Straight Kurta blends minimalist tailoring with effortless comfort. Woven from a premium breathable cotton-linen blend, it offers a crisp drape that stays cool through daytime rituals, pujas, and intimate celebrations. Finished with wooden buttons, side slits, and a refined band collar.",
    basePrice: 2799,
    salePrice: 2299,
    color: "Midnight Navy",
    sizes: DEFAULT_SIZES,
    fabric: "Cotton Linen Blend",
    careInstructions: "Gentle cold hand wash or dry clean. Do not bleach.",
    highlights: [
      "Soft breathable cotton-linen weave",
      "Minimalist band collar with subtle button placket",
      "Versatile straight silhouette for day-to-night wear",
      "Deep midnight navy fade-resistant dye",
    ],
    tags: ["navy kurta", "cotton linen kurta", "mens ethnic wear", "casual festive kurta", "straight kurta"],
    isNewArrival: true,
    seo: {
      title: "Midnight Navy Cotton Linen Straight Kurta | MAYRA ETHNIC",
      description:
        "Buy Midnight Navy Cotton Linen Straight Kurta for men. Breathable, crisp drape & minimalist band collar ideal for pujas, festivals & smart casual wear.",
      noIndex: false,
    },
  },

  // 2. Shacket (shacket)
  {
    name: "Charcoal Textured Wool Blend Men's Shacket",
    slug: "charcoal-textured-wool-blend-mens-shacket",
    sku: "MYR-SHK-001",
    categorySlug: "shacket",
    shortDescription: "Structured charcoal wool-blend overshirt jacket for smart layering.",
    description:
      "Bridge the gap between a shirt and a jacket with this Charcoal Textured Wool Blend Men's Shacket. Engineered with a structured drape, brushed matte texture, and dual chest flap pockets, it layers seamlessly over plain tees, turtlenecks, or crisp shirts. Ideal for evening outings, winter travel, and smart-casual occasions.",
    basePrice: 4499,
    salePrice: 3699,
    color: "Charcoal",
    sizes: DEFAULT_SIZES,
    fabric: "Textured Wool Blend",
    careInstructions: "Dry clean recommended. Do not tumble dry.",
    highlights: [
      "Structured overshirt silhouette with clean hem",
      "Warm brushed charcoal wool-blend fabric",
      "Dual utility chest flap pockets",
      "Matte tonal snap button closure",
    ],
    tags: ["mens shacket", "charcoal overshirt", "wool blend shacket", "smart casual jacket", "layering piece"],
    isNewArrival: true,
    seo: {
      title: "Charcoal Textured Wool Blend Men's Shacket | MAYRA ETHNIC",
      description:
        "Shop Charcoal Textured Wool Blend Shacket for men. Structured overshirt jacket with utility pockets for effortless smart-casual & evening layering.",
      noIndex: false,
    },
  },
  {
    name: "Olive Suede Finish Button-Up Shacket",
    slug: "olive-suede-finish-button-up-shacket",
    sku: "MYR-SHK-002",
    categorySlug: "shacket",
    shortDescription: "Soft-touch olive suede-finish shacket with tailored cuffs and relaxed fit.",
    description:
      "Crafted for modern versatility, the Olive Suede Finish Button-Up Shacket combines rich earthy tones with a velvety micro-suede texture. Designed with a slightly relaxed fit for effortless layering over shirts or kurtas, it features reinforced collar stitching, functional side pockets, and durable matte buttons.",
    basePrice: 4299,
    salePrice: 3499,
    color: "Olive Green",
    sizes: DEFAULT_SIZES,
    fabric: "Micro-Suede Poly Blend",
    careInstructions: "Spot clean or professional dry clean only.",
    highlights: [
      "Velvety matte olive suede finish",
      "Relaxed layering fit with button cuffs",
      "Side seam pockets for daily essentials",
      "Pairs well with denim, chinos, or Indo-western wear",
    ],
    tags: ["olive shacket", "suede shacket", "mens overshirt", "button up jacket", "winter layering"],
    seo: {
      title: "Olive Suede Finish Button-Up Shacket | MAYRA ETHNIC",
      description:
        "Discover our Olive Suede Finish Button-Up Shacket for men. Velvety matte texture, relaxed layering fit & versatile styling for casual or festive looks.",
      noIndex: false,
    },
  },

  // 3. Kurta Jacket (kurta-jacket)
  {
    name: "Emerald Silk Kurta with Jacquard Nehru Jacket",
    slug: "emerald-silk-kurta-jacquard-nehru-jacket",
    sku: "MYR-KJK-001",
    categorySlug: "kurta-jacket",
    shortDescription: "Emerald green silk kurta layered with a woven jacquard Nehru jacket.",
    description:
      "Make a regal entrance in this Emerald Silk Kurta with Jacquard Nehru Jacket set. The jewel-toned silk blend kurta is paired with a finely woven tonal jacquard sleeveless jacket finished with antique brass buttons and a welt pocket square slot. Perfect for sangeet nights, cocktail receptions, and wedding celebrations.",
    basePrice: 7999,
    salePrice: 6499,
    color: "Emerald Green",
    sizes: DEFAULT_SIZES,
    fabric: "Art Silk & Woven Jacquard",
    careInstructions: "Dry clean only. Store in a breathable garment bag.",
    highlights: [
      "2-piece set: emerald silk kurta and jacquard jacket",
      "Rich woven floral jacquard texture",
      "Antique brass buttons with pocket square welt",
      "Tailored slim-regular festive fit",
    ],
    tags: ["kurta jacket set", "nehru jacket kurta", "emerald kurta", "wedding kurta set", "sangeet outfit"],
    featured: true,
    isBestseller: true,
    seo: {
      title: "Emerald Silk Kurta with Jacquard Nehru Jacket | MAYRA ETHNIC",
      description:
        "Shop Emerald Silk Kurta with Jacquard Nehru Jacket set for men. Regal wedding & sangeet ethnic wear crafted in rich art silk with antique buttons.",
      noIndex: false,
    },
  },
  {
    name: "Champagne Beige Kurta with Mirror-Work Bundi Jacket",
    slug: "champagne-beige-kurta-mirror-work-bundi-jacket",
    sku: "MYR-KJK-002",
    categorySlug: "kurta-jacket",
    shortDescription: "Champagne silk kurta paired with a festive mirror-work bundi jacket.",
    description:
      "Luminous and refined, the Champagne Beige Kurta with Mirror-Work Bundi Jacket brings subtle sparkle to daytime weddings and haldi-mehendi festivities. The smooth champagne kurta creates a sleek base for the intricately embroidered bundi featuring delicate thread and faux-mirror accents.",
    basePrice: 8499,
    salePrice: 6999,
    color: "Champagne Beige",
    sizes: DEFAULT_SIZES,
    fabric: "Silk Blend with Embroidered Bundi",
    careInstructions: "Dry clean only. Do not iron directly over mirror work.",
    highlights: [
      "Intricate thread and mirror-work bundi jacket",
      "Luminous champagne beige base kurta",
      "Ideal for haldi, mehendi, and festive receptions",
      "Comfortable inner lining on jacket",
    ],
    tags: ["beige kurta jacket", "mirror work bundi", "festive kurta jacket", "mens wedding wear", "bundi set"],
    isNewArrival: true,
    seo: {
      title: "Champagne Kurta with Mirror-Work Bundi Jacket | MAYRA ETHNIC",
      description:
        "Buy Champagne Beige Kurta with Mirror-Work Bundi Jacket. Handcrafted festive layering for weddings, mehendi & celebrations with soft inner lining.",
      noIndex: false,
    },
  },

  // 4. Kurta Dupatta (kurta-dupatta)
  {
    name: "Royal Wine Silk Kurta with Woven Banarasi Dupatta",
    slug: "royal-wine-silk-kurta-woven-banarasi-dupatta",
    sku: "MYR-KDP-001",
    categorySlug: "kurta-dupatta",
    shortDescription: "Deep wine silk kurta paired with a rich gold-bordered Banarasi dupatta.",
    description:
      "Exude classic Indian grandeur with the Royal Wine Silk Kurta with Woven Banarasi Dupatta. Tailored in a rich wine-burgundy silk blend, the understated kurta lets the intricately woven Banarasi zari-border dupatta take center stage. An effortless statement ensemble for wedding ceremonies and festive evenings.",
    basePrice: 6499,
    salePrice: 5299,
    color: "Royal Wine",
    sizes: DEFAULT_SIZES,
    fabric: "Art Silk & Banarasi Weave Dupatta",
    careInstructions: "Dry clean only. Store dupatta folded in muslin cloth.",
    highlights: [
      "Includes matching Banarasi zari-border dupatta",
      "Deep royal wine silk blend kurta",
      "Crisp mandarin collar with tonal detailing",
      "Designed for wedding pheras and festive nights",
    ],
    tags: ["kurta dupatta set", "banarasi dupatta kurta", "wine kurta men", "wedding ethnic wear", "festive kurta"],
    featured: true,
    seo: {
      title: "Royal Wine Silk Kurta with Banarasi Dupatta | MAYRA ETHNIC",
      description:
        "Shop Royal Wine Silk Kurta with Woven Banarasi Dupatta for men. Rich wedding ethnic ensemble featuring zari-bordered dupatta & tailored silk kurta.",
      noIndex: false,
    },
  },
  {
    name: "Ivory Chikankari Kurta with Organza Embroidered Dupatta",
    slug: "ivory-chikankari-kurta-organza-embroidered-dupatta",
    sku: "MYR-KDP-002",
    categorySlug: "kurta-dupatta",
    shortDescription: "Ivory chikankari kurta styled with a sheer embroidered organza dupatta.",
    description:
      "Graceful and airy, this Ivory Chikankari Kurta with Organza Embroidered Dupatta is crafted for daytime weddings, roka ceremonies, and festive celebrations. The all-over tonal chikankari motif work on breathable cotton-silk is complemented by a lightweight scalloped organza dupatta for a refined silhouette.",
    basePrice: 6999,
    salePrice: 5699,
    color: "Ivory",
    sizes: DEFAULT_SIZES,
    fabric: "Cotton Silk & Organza",
    careInstructions: "Dry clean only. Steam lightly on reverse.",
    highlights: [
      "All-over tonal chikankari embroidery",
      "Lightweight sheer organza dupatta included",
      "Breathable ivory cotton-silk kurta",
      "Refined choice for day weddings and roka",
    ],
    tags: ["ivory kurta dupatta", "chikankari kurta men", "organza dupatta", "roka outfit men", "day wedding kurta"],
    isNewArrival: true,
    seo: {
      title: "Ivory Chikankari Kurta with Organza Dupatta | MAYRA ETHNIC",
      description:
        "Buy Ivory Chikankari Kurta with Organza Embroidered Dupatta. Airy, handcrafted men's ethnic set perfect for day weddings, roka & festive gatherings.",
      noIndex: false,
    },
  },

  // 5. Kurta Cord Set (kurta-cord-set)
  {
    name: "Sage Green Embroidered Kurta Co-ord Set",
    slug: "sage-green-embroidered-kurta-coord-set",
    sku: "MYR-KCS-001",
    categorySlug: "kurta-cord-set",
    shortDescription: "Contemporary sage green embroidered kurta paired with matching straight trousers.",
    description:
      "Effortless coordination meets modern ethnic tailoring in this Sage Green Embroidered Kurta Co-ord Set. Featuring subtle tonal geometric embroidery on the kurta and relaxed straight-cut matching trousers with an elasticated back waist, this 2-piece set delivers polished style from festive brunches to evening soirées.",
    basePrice: 5499,
    salePrice: 4499,
    color: "Sage Green",
    sizes: DEFAULT_SIZES,
    fabric: "Chanderi Cotton Silk",
    careInstructions: "Dry clean only. Low heat iron.",
    highlights: [
      "Matched 2-piece kurta and straight trouser co-ord",
      "Subtle tonal geometric embroidery",
      "Comfortable elasticated back waistband",
      "Breathable sage green cotton-silk fabric",
    ],
    tags: ["kurta cord set", "mens co-ord set", "sage green kurta", "festive coord", "embroidered kurta set"],
    featured: true,
    isBestseller: true,
    seo: {
      title: "Sage Green Embroidered Kurta Co-ord Set | MAYRA ETHNIC",
      description:
        "Shop Sage Green Embroidered Kurta Co-ord Set for men. Matching 2-piece cotton-silk kurta and trousers crafted for modern festive & wedding wear.",
      noIndex: false,
    },
  },
  {
    name: "Terracotta Textured Cotton Kurta Co-ord Set",
    slug: "terracotta-textured-cotton-kurta-coord-set",
    sku: "MYR-KCS-002",
    categorySlug: "kurta-cord-set",
    shortDescription: "Earthy terracotta textured kurta matched with relaxed tapered trousers.",
    description:
      "Designed for understated sophistication, the Terracotta Textured Cotton Kurta Co-ord Set offers an elevated monochrome look. Woven from breathable slub cotton with a tactile finish, the relaxed kurta pairs seamlessly with tailored tapered trousers featuring deep side pockets for practical festive wear.",
    basePrice: 4999,
    salePrice: 3999,
    color: "Terracotta",
    sizes: DEFAULT_SIZES,
    fabric: "Slub Textured Cotton",
    careInstructions: "Gentle cold wash separately or dry clean.",
    highlights: [
      "Monochrome terracotta textured slub cotton",
      "Relaxed kurta paired with tapered trousers",
      "Side pockets on both kurta and trousers",
      "Breathable all-season festive silhouette",
    ],
    tags: ["terracotta coord set", "cotton kurta cord", "mens kurta set", "monochrome ethnic", "festive wear"],
    isNewArrival: true,
    seo: {
      title: "Terracotta Textured Cotton Kurta Co-ord Set | MAYRA ETHNIC",
      description:
        "Buy Terracotta Textured Cotton Kurta Co-ord Set for men. Breathable monochrome 2-piece kurta and trouser set for effortless festive dressing.",
      noIndex: false,
    },
  },

  // 6. Open Jodhpuri (open-jodhpuri)
  {
    name: "Obsidian Black Velvet Open Jodhpuri Set",
    slug: "obsidian-black-velvet-open-jodhpuri-set",
    sku: "MYR-OJD-001",
    categorySlug: "open-jodhpuri",
    shortDescription: "Structured black velvet open-front Jodhpuri jacket over tonal silk kurta.",
    description:
      "Command every reception in the Obsidian Black Velvet Open Jodhpuri Set. The sharp open-front Jodhpuri jacket is tailored from plush micro-velvet with hand-detailed antique gold collar accents and structured shoulders, layered smoothly over a tonal black silk inner kurta for timeless royal allure.",
    basePrice: 12999,
    salePrice: 10999,
    color: "Obsidian Black",
    sizes: DEFAULT_SIZES,
    fabric: "Micro Velvet & Silk Blend Inner",
    careInstructions: "Dry clean only. Steam vertically to preserve velvet pile.",
    highlights: [
      "Plush obsidian black micro-velvet open jacket",
      "Subtle antique gold embroidery on collar",
      "Includes matching tonal inner kurta",
      "Structured royal silhouette for receptions",
    ],
    tags: ["open jodhpuri", "black velvet jodhpuri", "royal wedding outfit", "reception wear men", "jodhpuri suit"],
    featured: true,
    isBestseller: true,
    seo: {
      title: "Obsidian Black Velvet Open Jodhpuri Set | MAYRA ETHNIC",
      description:
        "Shop Obsidian Black Velvet Open Jodhpuri Set for men. Plush micro-velvet open jacket with tonal silk inner kurta for weddings & grand receptions.",
      noIndex: false,
    },
  },
  {
    name: "Ivory Raw Silk Open Jodhpuri Jacket Ensemble",
    slug: "ivory-raw-silk-open-jodhpuri-jacket-ensemble",
    sku: "MYR-OJD-002",
    categorySlug: "open-jodhpuri",
    shortDescription: "Refined ivory raw silk open Jodhpuri with subtle pearl button detailing.",
    description:
      "An heirloom-worthy silhouette for daytime weddings and engagement ceremonies, the Ivory Raw Silk Open Jodhpuri Jacket Ensemble showcases crisp architectural tailoring. Crafted from lustrous raw silk with a breathable satin lining, it drapes gracefully over a coordinated inner kurta and tailored trousers.",
    basePrice: 11999,
    salePrice: 9999,
    color: "Ivory",
    sizes: DEFAULT_SIZES,
    fabric: "Raw Silk Blend",
    careInstructions: "Dry clean only. Store hung in padded hanger.",
    highlights: [
      "Lustrous ivory raw silk exterior",
      "Clean open-front tailored Jodhpuri cut",
      "Breathable inner satin lining",
      "Ideal for engagements, sangeet & day weddings",
    ],
    tags: ["ivory open jodhpuri", "raw silk jodhpuri", "engagement outfit men", "designer jodhpuri", "ethnic jacket"],
    isNewArrival: true,
    seo: {
      title: "Ivory Raw Silk Open Jodhpuri Jacket Set | MAYRA ETHNIC",
      description:
        "Buy Ivory Raw Silk Open Jodhpuri Jacket Ensemble for men. Crisp tailored open-front royal silhouette ideal for engagements & wedding ceremonies.",
      noIndex: false,
    },
  },

  // 7. Bandgala (bandgala)
  {
    name: "Royal Navy Raw Silk Bandhgala Suit",
    slug: "royal-navy-raw-silk-bandhgala-suit",
    sku: "MYR-BDG-001",
    categorySlug: "bandgala",
    shortDescription: "Tailored royal navy raw silk Bandhgala suit with antique metallic buttons.",
    description:
      "A cornerstone of Indian formalwear, the Royal Navy Raw Silk Bandhgala Suit is meticulously tailored for sharp poise. Cut in a structured slim-regular fit from rich raw silk blend fabric, it features a high mandarin collar, antique crest buttons, full inner lining, and matching straight-fit formal trousers.",
    basePrice: 11499,
    salePrice: 9499,
    color: "Royal Navy",
    sizes: DEFAULT_SIZES,
    fabric: "Raw Silk Blend",
    careInstructions: "Dry clean only. Use wide wooden hanger.",
    highlights: [
      "High-structured mandarin collar Bandhgala",
      "Antique metallic crest button front",
      "Includes matching tailored formal trousers",
      "Breathable full jacquard lining",
    ],
    tags: ["bandhgala suit", "bandgala men", "navy bandhgala", "jodhpuri bandhgala", "wedding suit men"],
    featured: true,
    isBestseller: true,
    seo: {
      title: "Royal Navy Raw Silk Bandhgala Suit | MAYRA ETHNIC",
      description:
        "Shop Royal Navy Raw Silk Bandhgala Suit for men. Tailored high-collar jacket with antique buttons & matching trousers for weddings and formal galas.",
      noIndex: false,
    },
  },
  {
    name: "Deep Burgundy Jacquard Bandhgala Suit",
    slug: "deep-burgundy-jacquard-bandhgala-suit",
    sku: "MYR-BDG-002",
    categorySlug: "bandgala",
    shortDescription: "Regal burgundy self-woven jacquard Bandhgala paired with black trousers.",
    description:
      "Turn heads at cocktail nights and wedding receptions in the Deep Burgundy Jacquard Bandhgala Suit. The self-woven tonal floral jacquard adds understated depth and texture under evening lighting, while crisp padded shoulders and tailored black formal trousers deliver a commanding silhouette.",
    basePrice: 12499,
    salePrice: 10499,
    color: "Deep Burgundy",
    sizes: DEFAULT_SIZES,
    fabric: "Woven Jacquard Blend",
    careInstructions: "Dry clean only.",
    highlights: [
      "Self-woven tonal floral jacquard fabric",
      "Crisp padded shoulder formal construction",
      "Contrasting jet-black tailored trousers",
      "Welt chest pocket for silk pocket square",
    ],
    tags: ["burgundy bandhgala", "jacquard bandhgala", "reception bandhgala", "mens wedding suit", "designer bandgala"],
    seo: {
      title: "Deep Burgundy Jacquard Bandhgala Suit | MAYRA ETHNIC",
      description:
        "Buy Deep Burgundy Jacquard Bandhgala Suit for men. Tonal self-woven jacquard jacket paired with black trousers for receptions & black-tie events.",
      noIndex: false,
    },
  },

  // 8. Indo Western (indo-western)
  {
    name: "Ivory Gold Asymmetrical Indo Western Sherwani Set",
    slug: "ivory-gold-asymmetrical-indo-western-sherwani-set",
    sku: "MYR-IND-001",
    categorySlug: "indo-western",
    shortDescription: "Modern asymmetrical ivory Indo-western jacket with delicate gold zari work.",
    description:
      "Blending heritage craftsmanship with contemporary tailoring, this Ivory Gold Asymmetrical Indo Western Sherwani Set features a sculpted diagonal front drape adorned with fine gold zari embroidery. Paired with crisp ivory slim trousers, it is an effortlessly regal choice for sangeet, engagement, and wedding receptions.",
    basePrice: 13999,
    salePrice: 11499,
    color: "Ivory Gold",
    sizes: DEFAULT_SIZES,
    fabric: "Jacquard Silk Blend",
    careInstructions: "Dry clean only. Avoid folding over embroidered panels.",
    highlights: [
      "Sculpted asymmetrical overlap front",
      "Fine gold zari accent embroidery",
      "Includes matching tailored slim trousers",
      "Statement silhouette for sangeet & receptions",
    ],
    tags: ["indo western men", "asymmetrical indo western", "ivory indo western", "wedding sherwani", "sangeet outfit"],
    featured: true,
    isNewArrival: true,
    seo: {
      title: "Ivory Gold Asymmetrical Indo Western Set | MAYRA ETHNIC",
      description:
        "Shop Ivory Gold Asymmetrical Indo Western Set for men. Sculpted diagonal drape with fine zari work & slim trousers for weddings and sangeet nights.",
      noIndex: false,
    },
  },
  {
    name: "Midnight Teal Draped Indo Western Jacket Set",
    slug: "midnight-teal-draped-indo-western-jacket-set",
    sku: "MYR-IND-002",
    categorySlug: "indo-western",
    shortDescription: "Contemporary midnight teal Indo-western silhouette with integrated cowl drape.",
    description:
      "Designed for the modern groom and wedding guest, the Midnight Teal Draped Indo Western Jacket Set pairs rich jewel-toned suiting fabric with an attached flowing cowl drape. Sharp tailoring at the shoulders and waist keeps the look sleek, structured, and camera-ready all evening.",
    basePrice: 12999,
    salePrice: 10999,
    color: "Midnight Teal",
    sizes: DEFAULT_SIZES,
    fabric: "Premium Suiting Silk Blend",
    careInstructions: "Dry clean only.",
    highlights: [
      "Integrated flowing cowl drape styling",
      "Rich midnight teal jewel-toned finish",
      "Structured slim-fit tailoring",
      "Perfect for cocktail nights and receptions",
    ],
    tags: ["teal indo western", "draped indo western", "modern groom wear", "cocktail ethnic wear", "indo western suit"],
    isBestseller: true,
    seo: {
      title: "Midnight Teal Draped Indo Western Set | MAYRA ETHNIC",
      description:
        "Buy Midnight Teal Draped Indo Western Jacket Set for men. Modern cowl drape styling in jewel-toned silk blend for cocktail & reception evenings.",
      noIndex: false,
    },
  },

  // 9. Blazer (blazer)
  {
    name: "Charcoal Double-Breasted Tailored Men's Blazer",
    slug: "charcoal-double-breasted-tailored-mens-blazer",
    sku: "MYR-BLZ-001",
    categorySlug: "blazer",
    shortDescription: "Sharp charcoal double-breasted blazer with peak lapels and structured shoulders.",
    description:
      "Exude boardroom-to-banquet authority in the Charcoal Double-Breasted Tailored Men's Blazer. Tailored from a crease-resistant wool-viscose blend, this sharp silhouette features bold peak lapels, matte horn buttons, double rear vents, and a silky inner lining for effortless all-day drape.",
    basePrice: 8999,
    salePrice: 7499,
    color: "Charcoal",
    sizes: DEFAULT_SIZES,
    fabric: "Wool Viscose Suiting Blend",
    careInstructions: "Dry clean only. Steam lightly between wears.",
    highlights: [
      "Classic 6-button double-breasted front",
      "Sharp peak lapels with structured shoulders",
      "Crease-resistant wool-viscose blend",
      "Double rear vents for ease of movement",
    ],
    tags: ["mens blazer", "double breasted blazer", "charcoal blazer", "formal blazer", "evening jacket"],
    featured: true,
    seo: {
      title: "Charcoal Double-Breasted Tailored Blazer | MAYRA ETHNIC",
      description:
        "Shop Charcoal Double-Breasted Tailored Men's Blazer. Sharp peak lapels, structured fit & crease-resistant wool blend for formal & evening events.",
      noIndex: false,
    },
  },
  {
    name: "Midnight Blue Satin-Trim Single-Breasted Blazer",
    slug: "midnight-blue-satin-trim-single-breasted-blazer",
    sku: "MYR-BLZ-002",
    categorySlug: "blazer",
    shortDescription: "Sleek midnight blue evening blazer with subtle satin lapel trim.",
    description:
      "Crafted for cocktail parties and formal dinners, the Midnight Blue Satin-Trim Single-Breasted Blazer delivers modern sophistication. The deep midnight navy suiting fabric is elevated by subtle satin-trimmed notch lapels, flap pockets, and a tailored slim fit that pairs sharply with crisp white shirts or black knitwear.",
    basePrice: 7999,
    salePrice: 6499,
    color: "Midnight Blue",
    sizes: DEFAULT_SIZES,
    fabric: "Premium Terry Rayon Blend",
    careInstructions: "Dry clean only.",
    highlights: [
      "Subtle satin-trimmed notch lapels",
      "Sleek single-breasted two-button closure",
      "Tailored slim evening silhouette",
      "Versatile pairing with dress pants or chinos",
    ],
    tags: ["midnight blue blazer", "party blazer men", "slim fit blazer", "cocktail blazer", "formal jacket"],
    isNewArrival: true,
    seo: {
      title: "Midnight Blue Satin-Trim Evening Blazer | MAYRA ETHNIC",
      description:
        "Buy Midnight Blue Satin-Trim Single-Breasted Blazer for men. Sleek tailored evening jacket crafted for cocktail nights, dinners & celebrations.",
      noIndex: false,
    },
  },

  // 10. Tuxedo (tuxedo)
  {
    name: "Jet Black Velvet Peak-Lapel Tuxedo",
    slug: "jet-black-velvet-peak-lapel-tuxedo",
    sku: "MYR-TUX-001",
    categorySlug: "tuxedo",
    shortDescription: "Black-tie velvet tuxedo with glossy satin peak lapels and tailored fit.",
    description:
      "Own the black-tie dress code in the Jet Black Velvet Peak-Lapel Tuxedo. Tailored from rich plush velvet, it features glossy black satin peak lapels, satin-covered buttons, and precision-cut shoulders. Designed for grand wedding receptions, gala dinners, and formal evening celebrations.",
    basePrice: 13999,
    salePrice: 11499,
    color: "Jet Black",
    sizes: DEFAULT_SIZES,
    fabric: "Plush Velvet with Satin Lapels",
    careInstructions: "Dry clean only. Do not press directly on velvet.",
    highlights: [
      "Plush jet-black velvet evening jacket",
      "Glossy satin peak lapels and covered buttons",
      "Structured slim-tailored black-tie fit",
      "Breathable silky satin interior lining",
    ],
    tags: ["black velvet tuxedo", "mens tuxedo", "black tie tuxedo", "reception tuxedo", "peak lapel tuxedo"],
    featured: true,
    isBestseller: true,
    seo: {
      title: "Jet Black Velvet Peak-Lapel Tuxedo | MAYRA ETHNIC",
      description:
        "Shop Jet Black Velvet Peak-Lapel Tuxedo for men. Plush velvet jacket with glossy satin lapels crafted for black-tie receptions & gala evenings.",
      noIndex: false,
    },
  },
  {
    name: "Emerald Green Shawl-Lapel Dinner Tuxedo",
    slug: "emerald-green-shawl-lapel-dinner-tuxedo",
    sku: "MYR-TUX-002",
    categorySlug: "tuxedo",
    shortDescription: "Statement emerald tuxedo featuring curved black satin shawl lapels.",
    description:
      "A bold alternative to traditional black tie, the Emerald Green Shawl-Lapel Dinner Tuxedo radiates timeless elegance. Finished with smooth contrasting black satin shawl lapels, a single satin button closure, and sleek welt pockets, it is built to stand out effortlessly at receptions and cocktail galas.",
    basePrice: 13499,
    salePrice: 10999,
    color: "Emerald Green",
    sizes: DEFAULT_SIZES,
    fabric: "Super Fine Suiting Blend with Satin Lapel",
    careInstructions: "Dry clean only.",
    highlights: [
      "Rich emerald green formal finish",
      "Contrasting black satin shawl lapel",
      "Single-button evening tuxedo cut",
      "Ideal for wedding receptions & galas",
    ],
    tags: ["emerald tuxedo", "shawl lapel tuxedo", "dinner jacket men", "cocktail tuxedo", "luxury tuxedo"],
    isNewArrival: true,
    seo: {
      title: "Emerald Green Shawl-Lapel Dinner Tuxedo | MAYRA ETHNIC",
      description:
        "Buy Emerald Green Shawl-Lapel Dinner Tuxedo for men. Striking jewel-toned tuxedo with black satin lapels for receptions & formal cocktail nights.",
      noIndex: false,
    },
  },

  // 11. Half Jacket (jacket-half)
  {
    name: "Ivory Woven Silk Nehru Half Jacket",
    slug: "ivory-woven-silk-nehru-half-jacket",
    sku: "MYR-JHF-001",
    categorySlug: "jacket-half",
    shortDescription: "Classic ivory sleeveless Nehru half jacket with subtle textured weave.",
    description:
      "An effortlessly versatile layering staple, this Ivory Woven Silk Nehru Half Jacket elevates both kurtas and crisp button-down shirts. Tailored from finely textured art silk with a neat mandarin collar, antique tonal buttons, and a tailored waist, it transitions seamlessly from pujas to cocktail evenings.",
    basePrice: 3499,
    salePrice: 2899,
    color: "Ivory",
    sizes: DEFAULT_SIZES,
    fabric: "Textured Art Silk",
    careInstructions: "Dry clean only.",
    highlights: [
      "Sleeveless tailored Nehru half jacket",
      "Versatile ivory textured silk weave",
      "Pairs with kurtas, shirts & trousers",
      "Smooth breathable inner lining",
    ],
    tags: ["nehru half jacket", "ivory modi jacket", "sleeveless ethnic jacket", "bundi jacket", "mens half jacket"],
    isBestseller: true,
    seo: {
      title: "Ivory Woven Silk Nehru Half Jacket | MAYRA ETHNIC",
      description:
        "Shop Ivory Woven Silk Nehru Half Jacket for men. Versatile sleeveless bundi jacket tailored to layer over kurtas & shirts for festive occasions.",
      noIndex: false,
    },
  },
  {
    name: "Maroon Brocade Festive Half Jacket",
    slug: "maroon-brocade-festive-half-jacket",
    sku: "MYR-JHF-002",
    categorySlug: "jacket-half",
    shortDescription: "Rich maroon brocade sleeveless half jacket with gold metallic motifs.",
    description:
      "Add instant festive richness to any plain kurta with the Maroon Brocade Festive Half Jacket. Woven with classic gold ethnic motifs on a deep maroon base, this structured sleeveless bundi jacket includes antique brass buttons, a chest welt pocket, and a clean curved hem.",
    basePrice: 3999,
    salePrice: 3299,
    color: "Maroon",
    sizes: DEFAULT_SIZES,
    fabric: "Woven Brocade Silk Blend",
    careInstructions: "Dry clean only.",
    highlights: [
      "Rich woven maroon and gold brocade",
      "Structured mandarin collar & welt pocket",
      "Antique brass buttons for heritage appeal",
      "Instantly elevates solid-color kurtas",
    ],
    tags: ["maroon half jacket", "brocade bundi", "festive nehru jacket", "wedding half jacket", "mens ethnic vest"],
    seo: {
      title: "Maroon Brocade Festive Half Jacket | MAYRA ETHNIC",
      description:
        "Buy Maroon Brocade Festive Half Jacket for men. Woven gold motif sleeveless bundi jacket to elevate kurtas for weddings & festive celebrations.",
      noIndex: false,
    },
  },

  // 12. Shirts (shirts)
  {
    name: "Crisp White Egyptian Cotton Formal Shirt",
    slug: "crisp-white-egyptian-cotton-formal-shirt",
    sku: "MYR-SHT-001",
    categorySlug: "shirts",
    shortDescription: "Tailored crisp white 100% cotton dress shirt for tuxedos, blazers & formalwear.",
    description:
      "Every sharp wardrobe begins with the Crisp White Egyptian Cotton Formal Shirt. Woven from long-staple breathable cotton with a silky smooth hand-feel, it features a structured spread collar, French-inspired clean placket, and tailored slim-regular fit ideal beneath blazers, Bandhgalas, or tuxedos.",
    basePrice: 2499,
    salePrice: 1999,
    color: "Crisp White",
    sizes: DEFAULT_SIZES,
    fabric: "100% Egyptian Cotton Blend",
    careInstructions: "Machine wash cold gentle cycle. Steam or warm iron.",
    highlights: [
      "Silky smooth long-staple cotton weave",
      "Structured spread collar stays crisp",
      "Tailored slim-regular silhouette",
      "Ideal base for blazers, suits & tuxedos",
    ],
    tags: ["white formal shirt", "mens dress shirt", "cotton shirt men", "tuxedo shirt", "tailored white shirt"],
    isBestseller: true,
    seo: {
      title: "Crisp White Egyptian Cotton Formal Shirt | MAYRA ETHNIC",
      description:
        "Shop Crisp White Egyptian Cotton Formal Shirt for men. Breathable tailored dress shirt with spread collar built for blazers, suits & tuxedos.",
      noIndex: false,
    },
  },
  {
    name: "Stone Beige Satin Silk Party Shirt",
    slug: "stone-beige-satin-silk-party-shirt",
    sku: "MYR-SHT-002",
    categorySlug: "shirts",
    shortDescription: "Lustrous stone beige satin-blend shirt for cocktail nights & smart evenings.",
    description:
      "Effortlessly elevate evening styling with the Stone Beige Satin Silk Party Shirt. Crafted from a fluid, softly lustrous satin blend, it drapes cleanly on the body without clinging. Finished with concealed-feel tonal buttons, rounded barrel cuffs, and a versatile modern collar.",
    basePrice: 2799,
    salePrice: 2299,
    color: "Stone Beige",
    sizes: DEFAULT_SIZES,
    fabric: "Satin Silk Blend",
    careInstructions: "Cold gentle hand wash or dry clean. Steam on low.",
    highlights: [
      "Softly lustrous stone beige satin drape",
      "Fluid breathable feel for evening wear",
      "Clean tonal buttons & barrel cuffs",
      "Pairs effortlessly with black or navy trousers",
    ],
    tags: ["beige party shirt", "satin shirt men", "silk blend shirt", "evening shirt men", "cocktail shirt"],
    isNewArrival: true,
    seo: {
      title: "Stone Beige Satin Silk Party Shirt | MAYRA ETHNIC",
      description:
        "Buy Stone Beige Satin Silk Party Shirt for men. Fluid, softly lustrous satin-blend shirt crafted for cocktail nights, dinners & smart styling.",
      noIndex: false,
    },
  },

  // 13. Pants (pants)
  {
    name: "Jet Black Pleated Tailored Formal Trousers",
    slug: "jet-black-pleated-tailored-formal-trousers",
    sku: "MYR-PNT-001",
    categorySlug: "pants",
    shortDescription: "Sharp jet-black tailored formal pants with clean front pleats and slim taper.",
    description:
      "Precision-cut for sharp evening and formal dressing, these Jet Black Pleated Tailored Formal Trousers feature a subtle front pleat for extra ease and a clean tapered ankle. Woven from crease-resistant suiting fabric with extended hook-bar waistband closure and deep side pockets.",
    basePrice: 2999,
    salePrice: 2499,
    color: "Jet Black",
    sizes: PANT_SIZES,
    fabric: "Crease-Resistant Suiting Blend",
    careInstructions: "Dry clean recommended or gentle cold wash.",
    highlights: [
      "Sharp jet-black tailored formal cut",
      "Single front pleat for comfortable movement",
      "Extended hook-and-bar waistband closure",
      "Pairs with blazers, Bandhgalas & party shirts",
    ],
    tags: ["black formal pants", "pleated trousers men", "tailored pants", "dress trousers", "evening pants"],
    isBestseller: true,
    seo: {
      title: "Jet Black Pleated Tailored Formal Trousers | MAYRA ETHNIC",
      description:
        "Shop Jet Black Pleated Tailored Formal Trousers for men. Crease-resistant suiting fabric with crisp taper for blazers, tuxedos & dress shirts.",
      noIndex: false,
    },
  },
  {
    name: "Ivory Cream Straight-Fit Linen Blend Trousers",
    slug: "ivory-cream-straight-fit-linen-blend-trousers",
    sku: "MYR-PNT-002",
    categorySlug: "pants",
    shortDescription: "Breathable ivory cream linen-blend pants tailored for kurtas and smart casuals.",
    description:
      "Designed for effortless pairing across both ethnic and modern wardrobes, the Ivory Cream Straight-Fit Linen Blend Trousers offer crisp comfort in warm weather. Featuring a clean flat front, breathable drape, side slash pockets, and discreet button-welt back pockets.",
    basePrice: 2699,
    salePrice: 2199,
    color: "Ivory Cream",
    sizes: PANT_SIZES,
    fabric: "Cotton Linen Blend",
    careInstructions: "Gentle cold wash or dry clean. Warm iron.",
    highlights: [
      "Breathable ivory cream cotton-linen blend",
      "Versatile straight-fit flat-front silhouette",
      "Pairs seamlessly with kurtas & shackets",
      "Deep side pockets and buttoned welt back pockets",
    ],
    tags: ["ivory trousers men", "linen blend pants", "kurta pants", "cream formal pants", "straight fit trousers"],
    isNewArrival: true,
    seo: {
      title: "Ivory Cream Linen Blend Straight Trousers | MAYRA ETHNIC",
      description:
        "Buy Ivory Cream Straight-Fit Linen Blend Trousers for men. Breathable flat-front pants perfect to pair with kurtas, shackets & festive shirts.",
      noIndex: false,
    },
  },
];

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is missing in environment");
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB. Seeding 26 products across 13 categories...");

  let inserted = 0;
  let updated = 0;

  for (const item of products) {
    const stockPerSize = 10;
    const variants = item.sizes.map((size) => ({
      sku: `${item.sku}-${size}`,
      size,
      color: item.color,
      stock: stockPerSize,
      reservedQuantity: 0,
      isActive: true,
    }));

    const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);

    const payload = {
      name: item.name,
      slug: item.slug,
      brand: "MAYRA ETHNIC",
      description: item.description,
      shortDescription: item.shortDescription,
      sku: item.sku,
      categorySlug: item.categorySlug,
      collectionSlugs: [],
      images: [], // Intentionally empty — user will upload images manually
      basePrice: item.basePrice,
      basePriceMinor: toPaise(item.basePrice),
      salePrice: item.salePrice,
      salePriceMinor: item.salePrice !== undefined ? toPaise(item.salePrice) : undefined,
      currency: "INR",
      variants,
      sizes: item.sizes,
      colors: [item.color],
      fabric: item.fabric,
      careInstructions: item.careInstructions,
      highlights: item.highlights,
      stock: totalStock,
      reservedQuantity: 0,
      lowStockThreshold: 5,
      status: "draft" as const, // Kept as draft until images are added manually
      featured: Boolean(item.featured),
      isNewArrival: Boolean(item.isNewArrival),
      isBestseller: Boolean(item.isBestseller),
      popularity: item.featured ? 80 : item.isBestseller ? 70 : 50,
      taxRate: 12,
      tags: item.tags,
      seo: item.seo,
    };

    const existing = await ProductModel.findOne({ slug: item.slug }).select("_id").lean();
    await ProductModel.updateOne(
      { slug: item.slug },
      { $set: payload },
      { upsert: true, runValidators: true },
    );

    if (existing) {
      updated++;
    } else {
      inserted++;
    }
  }

  console.log(`Done! Inserted: ${inserted}, Updated: ${updated}, Total processed: ${products.length}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
