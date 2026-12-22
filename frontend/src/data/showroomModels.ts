export interface ShowroomHotspot {
  id: string;
  number: number;
  label: string;
  detail: string;
  /** Position in percent inside the 2:3 PNG frame */
  x: number;
  y: number;
}

export interface ShowroomGarmentItem {
  id: string;
  name: string;
  pieceType: string;
  price?: string;
  image: string;
  href: string;
}

export interface ShowroomModel {
  id: string;
  name: string;
  image: string;
  outfitName: string;
  categoryLabel: string;
  categorySlug: string;
  description: string;
  productId?: string;
  hotspots: ShowroomHotspot[];
  relatedItems: ShowroomGarmentItem[];
}

/**
 * Centralized runway configuration for the supplied transparent PNG models.
 * Ordered so adjacent looks alternate light, dark, and rich tones for contrast
 * against the warm ivory Mughal arch background.
 */
export const SHOWROOM_MODELS: ShowroomModel[] = [
  {
    id: "look-01",
    name: "Maroon Gold-Crest Bandhgala",
    image: "/models/maroon-bandhgala.webp",
    outfitName: "Maroon Gold-Crest Bandhgala",
    categoryLabel: "Indo-Western",
    categorySlug: "indo-western",
    description:
      "Structured deep maroon bandhgala suit finished with gold-embroidered mandarin collar, crest pocket detail, and matching tailored trousers.",
    hotspots: [
      {
        id: "look-01-jacket",
        number: 1,
        label: "Gold-Crest Bandhgala Jacket",
        detail: "Embroidered collar with crest pocket motif",
        x: 54,
        y: 33,
      },
      {
        id: "look-01-trousers",
        number: 2,
        label: "Tailored Maroon Trousers",
        detail: "Matched slim-fit formal silhouette",
        x: 47,
        y: 66,
      },
    ],
    relatedItems: [
      {
        id: "look-01-item-1",
        name: "Maroon Gold-Crest Bandhgala Jacket",
        pieceType: "Bandhgala Coat",
        image: "/models/maroon-bandhgala.webp",
        href: "/shop?category=indo-western",
      },
      {
        id: "look-01-item-2",
        name: "Tailored Maroon Trousers",
        pieceType: "Formal Trouser",
        image: "/models/maroon-bandhgala.webp",
        href: "/shop?category=indo-western",
      },
      {
        id: "look-01-item-3",
        name: "Classic Brown Tassel Loafers",
        pieceType: "Footwear",
        image: "/models/maroon-bandhgala.webp",
        href: "/shop?category=indo-western",
      },
    ],
  },
  {
    id: "look-02",
    name: "Ivory Rose Embroidered Bandi",
    image: "/models/crimson-rose-bandi.webp",
    outfitName: "Ivory Rose Embroidered Bandi",
    categoryLabel: "Nehru Jackets",
    categorySlug: "nehru-jackets",
    description:
      "Warm ivory Nehru bandi jacket featuring crimson rose embroidery, styled over a crisp tonal kurta pajama.",
    hotspots: [
      {
        id: "look-02-bandi",
        number: 1,
        label: "Rose Embroidered Bandi",
        detail: "Floral threadwork across front panel",
        x: 52,
        y: 34,
      },
      {
        id: "look-02-kurta",
        number: 2,
        label: "Ivory Kurta Pajama Set",
        detail: "Tonal straight-cut celebratory base",
        x: 46,
        y: 68,
      },
    ],
    relatedItems: [
      {
        id: "look-02-item-1",
        name: "Crimson Rose Embroidered Bandi",
        pieceType: "Nehru Jacket",
        image: "/models/crimson-rose-bandi.webp",
        href: "/shop?category=nehru-jackets",
      },
      {
        id: "look-02-item-2",
        name: "Ivory Straight-Cut Kurta",
        pieceType: "Kurta",
        image: "/models/crimson-rose-bandi.webp",
        href: "/shop?category=kurtas",
      },
      {
        id: "look-02-item-3",
        name: "Ivory Tailored Pajama",
        pieceType: "Bottom Wear",
        image: "/models/crimson-rose-bandi.webp",
        href: "/shop?category=kurtas",
      },
      {
        id: "look-02-item-4",
        name: "Tan Leather Loafers",
        pieceType: "Footwear",
        image: "/models/crimson-rose-bandi.webp",
        href: "/shop?category=nehru-jackets",
      },
    ],
  },
  {
    id: "look-03",
    name: "Noir Embroidered Floral Jacket",
    image: "/models/noir-floral-jacket.webp",
    outfitName: "Noir Embroidered Floral Jacket",
    categoryLabel: "Indo-Western",
    categorySlug: "indo-western",
    description:
      "Monochrome black zip-up jacket accented with subtle floral embroidery along the shoulders and sleeves, paired with tailored black trousers.",
    hotspots: [
      {
        id: "look-03-jacket",
        number: 1,
        label: "Floral Embroidered Zip Jacket",
        detail: "All-black structured evening layer",
        x: 49,
        y: 31,
      },
      {
        id: "look-03-trousers",
        number: 2,
        label: "Tailored Black Trousers",
        detail: "Crisp straight-leg formal finish",
        x: 46,
        y: 67,
      },
    ],
    relatedItems: [
      {
        id: "look-03-item-1",
        name: "Noir Floral Embroidered Jacket",
        pieceType: "Evening Jacket",
        image: "/models/noir-floral-jacket.webp",
        href: "/shop?category=indo-western",
      },
      {
        id: "look-03-item-2",
        name: "Tailored Black Trousers",
        pieceType: "Formal Trouser",
        image: "/models/noir-floral-jacket.webp",
        href: "/shop?category=indo-western",
      },
      {
        id: "look-03-item-3",
        name: "Black Leather Loafers",
        pieceType: "Footwear",
        image: "/models/noir-floral-jacket.webp",
        href: "/shop?category=indo-western",
      },
    ],
  },
  {
    id: "look-04",
    name: "Ivory Pastel Floral Bandi Set",
    image: "/models/ivory-floral-bandi.webp",
    outfitName: "Ivory Pastel Floral Bandi Set",
    categoryLabel: "Nehru Jackets",
    categorySlug: "nehru-jackets",
    description:
      "Refined ivory Nehru jacket adorned with delicate pastel floral motifs, layered seamlessly over a classic beige kurta pajama.",
    hotspots: [
      {
        id: "look-04-bandi",
        number: 1,
        label: "Pastel Floral Bandi",
        detail: "Soft botanical embroidery on ivory base",
        x: 52,
        y: 34,
      },
      {
        id: "look-04-kurta",
        number: 2,
        label: "Beige Kurta & Pajama",
        detail: "Lightweight coordinated daytime set",
        x: 48,
        y: 67,
      },
    ],
    relatedItems: [
      {
        id: "look-04-item-1",
        name: "Pastel Floral Ivory Bandi",
        pieceType: "Nehru Jacket",
        image: "/models/ivory-floral-bandi.webp",
        href: "/shop?category=nehru-jackets",
      },
      {
        id: "look-04-item-2",
        name: "Beige Cotton-Silk Kurta",
        pieceType: "Kurta",
        image: "/models/ivory-floral-bandi.webp",
        href: "/shop?category=kurtas",
      },
      {
        id: "look-04-item-3",
        name: "Beige Straight Pajama",
        pieceType: "Bottom Wear",
        image: "/models/ivory-floral-bandi.webp",
        href: "/shop?category=kurtas",
      },
      {
        id: "look-04-item-4",
        name: "Tan Suede Loafers",
        pieceType: "Footwear",
        image: "/models/ivory-floral-bandi.webp",
        href: "/shop?category=nehru-jackets",
      },
    ],
  },
  {
    id: "look-05",
    name: "Crimson Paisley Brocade Jacket",
    image: "/models/maroon-paisley-jacket.webp",
    outfitName: "Crimson Paisley Brocade Jacket",
    categoryLabel: "Indo-Western",
    categorySlug: "indo-western",
    description:
      "Intricately woven crimson and gold paisley brocade jacket contrasted cleanly against ivory tailored trousers.",
    hotspots: [
      {
        id: "look-05-jacket",
        number: 1,
        label: "Paisley Brocade Jacket",
        detail: "All-over woven heritage motif with zip front",
        x: 50,
        y: 31,
      },
      {
        id: "look-05-trousers",
        number: 2,
        label: "Ivory Tailored Trousers",
        detail: "Balanced neutral contrast bottom",
        x: 48,
        y: 66,
      },
    ],
    relatedItems: [
      {
        id: "look-05-item-1",
        name: "Crimson Paisley Brocade Jacket",
        pieceType: "Brocade Jacket",
        image: "/models/maroon-paisley-jacket.webp",
        href: "/shop?category=indo-western",
      },
      {
        id: "look-05-item-2",
        name: "Ivory Tailored Trousers",
        pieceType: "Formal Trouser",
        image: "/models/maroon-paisley-jacket.webp",
        href: "/shop?category=indo-western",
      },
      {
        id: "look-05-item-3",
        name: "Brown Leather Loafers",
        pieceType: "Footwear",
        image: "/models/maroon-paisley-jacket.webp",
        href: "/shop?category=indo-western",
      },
    ],
  },
  {
    id: "look-06",
    name: "Ivory Gold-Crest Bandhgala",
    image: "/models/ivory-bandhgala.webp",
    outfitName: "Ivory Gold-Crest Bandhgala",
    categoryLabel: "Indo-Western",
    categorySlug: "indo-western",
    description:
      "Classic ivory bandhgala suit elevated with gold-embroidered collar detailing, crest pocket emblem, and coordinated trousers.",
    hotspots: [
      {
        id: "look-06-jacket",
        number: 1,
        label: "Ivory Bandhgala Jacket",
        detail: "Gold-trimmed collar & embroidered crest",
        x: 52,
        y: 33,
      },
      {
        id: "look-06-trousers",
        number: 2,
        label: "Tailored Ivory Trousers",
        detail: "Sharp tapered celebratory fit",
        x: 47,
        y: 67,
      },
    ],
    relatedItems: [
      {
        id: "look-06-item-1",
        name: "Ivory Royal Crest Sherwani",
        pieceType: "Bandhgala / Sherwani",
        price: "₹12,999",
        image: "/models/ivory-bandhgala.webp",
        href: "/shop/ivory-royal-crest-sherwani",
      },
      {
        id: "look-06-item-2",
        name: "Tailored Ivory Trousers",
        pieceType: "Formal Trouser",
        image: "/models/ivory-bandhgala.webp",
        href: "/shop?category=sherwanis",
      },
      {
        id: "look-06-item-3",
        name: "Classic Brown Tassel Loafers",
        pieceType: "Footwear",
        image: "/models/ivory-bandhgala.webp",
        href: "/shop?category=sherwanis",
      },
    ],
  },
  {
    id: "look-07",
    name: "Obsidian Gold-Border Sherwani",
    image: "/models/obsidian-sherwani-coat.webp",
    outfitName: "Obsidian Gold-Border Sherwani",
    categoryLabel: "Sherwanis",
    categorySlug: "sherwanis",
    description:
      "Statement black open-front sherwani coat finished with antique gold hem embroidery, pocket chain accent, and tonal inner layers.",
    hotspots: [
      {
        id: "look-07-coat",
        number: 1,
        label: "Gold-Border Sherwani Coat",
        detail: "Pocket chain & embroidered border trim",
        x: 54,
        y: 34,
      },
      {
        id: "look-07-hem",
        number: 2,
        label: "Embroidered Hem Panel",
        detail: "Ornate gold detailing along lower silhouette",
        x: 51,
        y: 55,
      },
    ],
    relatedItems: [
      {
        id: "look-07-item-1",
        name: "Obsidian Gold-Border Sherwani Coat",
        pieceType: "Open Sherwani Coat",
        image: "/models/obsidian-sherwani-coat.webp",
        href: "/shop?category=sherwanis",
      },
      {
        id: "look-07-item-2",
        name: "Tonal Black Inner Kurta",
        pieceType: "Inner Layer",
        image: "/models/obsidian-sherwani-coat.webp",
        href: "/shop?category=kurtas",
      },
      {
        id: "look-07-item-3",
        name: "Tailored Ethnic Trousers",
        pieceType: "Formal Trouser",
        image: "/models/obsidian-sherwani-coat.webp",
        href: "/shop?category=sherwanis",
      },
      {
        id: "look-07-item-4",
        name: "Classic Black Leather Loafers",
        pieceType: "Footwear",
        image: "/models/obsidian-sherwani-coat.webp",
        href: "/shop?category=sherwanis",
      },
      {
        id: "look-07-item-5",
        name: "Embroidered Pocket Brooch Chain",
        pieceType: "Accessory",
        image: "/models/obsidian-sherwani-coat.webp",
        href: "/shop?category=sherwanis",
      },
    ],
  },
];
