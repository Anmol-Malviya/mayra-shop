export interface ProductImage {
  url: string;
  publicId?: string;
  alt: string;
  isPrimary?: boolean;
  displayOrder?: number;
}

export interface ProductVariant {
  sku: string;
  size: string;
  color: string;
  priceOverride?: number;
  stock: number;
  reservedQuantity: number;
  isActive: boolean;
  imageUrl?: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  brand?: string;
  description: string;
  shortDescription?: string;
  sku: string;
  categorySlug: string;
  collectionSlugs: string[];
  images: ProductImage[];
  basePrice: number;
  salePrice?: number;
  currency: string;
  variants: ProductVariant[];
  sizes: string[];
  colors: string[];
  fabric?: string;
  careInstructions?: string;
  highlights?: string[];
  stock: number;
  reservedQuantity?: number;
  status: "draft" | "published" | "archived";
  featured: boolean;
  isNewArrival?: boolean;
  isBestseller?: boolean;
  showroomOrder?: number;
  taxRate: number;
  tags: string[];
  seo?: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    noIndex?: boolean;
  };
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
}

export interface Collection {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  featured: boolean;
}

export interface Banner {
  _id: string;
  title: string;
  imageUrl: string;
  altText: string;
  destinationUrl?: string;
  placement: string;
  displayOrder: number;
  isActive: boolean;
  publishAt?: string;
  unpublishAt?: string;
}

export interface ContentPage {
  _id: string;
  title: string;
  slug: string;
  content: string;
  status: "draft" | "published" | "archived";
  seo?: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    noIndex?: boolean;
  };
  publishedAt?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta & Record<string, unknown>;
}
