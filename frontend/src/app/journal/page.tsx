import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/showroom/Navbar";
import { SiteFooter } from "@/components/home/SiteFooter";
import { fetchCategories } from "@/lib/api";

export const metadata = {
  title: "Journal — MAYRA ETHNIC",
  description:
    "Styling guides, fabric craftsmanship notes, and occasion dressing stories from MAYRA ETHNIC.",
};

interface JournalEntry {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  image: string;
  imageAlt: string;
  shopHref: string;
  shopLabel: string;
}

const FEATURED_STORY: JournalEntry = {
  slug: "wedding-sherwani-guide",
  category: "Style Guide",
  title: "Choosing the Right Sherwani Silhouette for Every Wedding Function",
  excerpt:
    "From ivory jacquard daytime pheras to deep maroon gold-crest evening receptions — a practical guide to matching embroidery weight, collar structure, and drape to the hour of the celebration.",
  date: "December 2026",
  readTime: "4 min read",
  image: "/collections/collection-royal-wedding.webp",
  imageAlt: "MAYRA ETHNIC royal wedding sherwani silhouette",
  shopHref: "/shop?category=sherwanis",
  shopLabel: "Shop Sherwanis",
};

const STORIES: JournalEntry[] = [
  {
    slug: "festive-layering-kurtas",
    category: "Seasonal Edit",
    title: "How to Layer Nehru Jackets Over Festive Silk Kurtas",
    excerpt:
      "Balance textured bandi vests with clean solid kurtas using tonal contrast, crisp pocket squares, and tailored sleeve proportions.",
    date: "November 2026",
    readTime: "3 min read",
    image: "/products/mens-bandi-mustard.webp",
    imageAlt: "Mustard bandi jacket layered over ethnic kurta",
    shopHref: "/shop?category=nehru-jackets",
    shopLabel: "Explore Nehru Jackets",
  },
  {
    slug: "modern-indo-western",
    category: "Craftsmanship",
    title: "The Rise of Minimalist Indo-Western Tailoring",
    excerpt:
      "Clean asymmetrical cuts, matte tonal buttons, and structured shoulders designed to move effortlessly from cocktail nights to sangeet stages.",
    date: "October 2026",
    readTime: "3 min read",
    image: "/products/mens-indowestern-navy.webp",
    imageAlt: "Navy tailored Indo-Western outfit",
    shopHref: "/shop?category=indo-western",
    shopLabel: "Shop Indo-Western",
  },
  {
    slug: "fabric-care-silk-jacquard",
    category: "Garment Care",
    title: "Caring for Hand-Embroidered Silk and Jacquard",
    excerpt:
      "Breathable muslin storage, gentle steam pressing, and spot-care habits that keep metallic threadwork luminous season after season.",
    date: "September 2026",
    readTime: "2 min read",
    image: "/products/mens-sherwani-maroon.webp",
    imageAlt: "Maroon embroidered sherwani fabric detail",
    shopHref: "/shop",
    shopLabel: "Browse Collection",
  },
  {
    slug: "monochrome-bandhgala",
    category: "Occasion Edit",
    title: "Why a Charcoal Bandhgala Belongs in Every Wardrobe",
    excerpt:
      "Sharp, versatile, and understated — pair with tapered trousers and leather loafers for formal dinners and intimate receptions.",
    date: "August 2026",
    readTime: "3 min read",
    image: "/products/mens-nehru-charcoal.webp",
    imageAlt: "Charcoal bandhgala jacket",
    shopHref: "/shop?category=bandhgala",
    shopLabel: "View Bandhgalas",
  },
  {
    slug: "festive-color-palette",
    category: "Colour Notes",
    title: "Festive 2026 Palette: Saffron, Ivory & Deep Burgundy",
    excerpt:
      "Warm heritage hues reimagined in lighter weaves for comfortable all-day celebrations without losing ceremonial presence.",
    date: "July 2026",
    readTime: "3 min read",
    image: "/collections/collection-festive.webp",
    imageAlt: "Festive saffron kurta edit",
    shopHref: "/#collections",
    shopLabel: "View Collections",
  },
  {
    slug: "groom-checklist",
    category: "Wedding Prep",
    title: "The Groom's Three-Outfit Fitting Timeline",
    excerpt:
      "When to select fabrics, schedule your first basted fitting, and finalize footwear and accessories ahead of the wedding week.",
    date: "June 2026",
    readTime: "4 min read",
    image: "/products/mens-sherwani-maroon.webp",
    imageAlt: "Groom wedding attire fitting reference",
    shopHref: "/shop?category=sherwanis",
    shopLabel: "Plan Your Look",
  },
];

export default async function JournalPage() {
  const categories = await fetchCategories();

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        {/* Editorial Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/70 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-mayra-orange">
              Editorial
            </p>
            <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight text-slate-900 sm:text-4xl">
              The <span className="text-mayra-orange">Journal</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
              Styling notes, fabric craftsmanship stories, and occasion dressing guides from the MAYRA ETHNIC atelier.
            </p>
          </div>

          <Link
            href="/shop"
            className="group inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-slate-800 transition hover:border-mayra-orange hover:text-mayra-orange"
          >
            Explore Shop
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
              strokeWidth={1.75}
            />
          </Link>
        </div>

        {/* Featured Story */}
        <article className="mt-8 grid overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] md:mt-10 md:grid-cols-2">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 md:aspect-auto md:min-h-[380px]">
            <Image
              src={FEATURED_STORY.image}
              alt={FEATURED_STORY.imageAlt}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-top"
            />
          </div>

          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
            <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em]">
              <span className="text-mayra-orange">{FEATURED_STORY.category}</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">{FEATURED_STORY.readTime}</span>
            </div>

            <h2 className="mt-3 font-serif text-2xl font-normal leading-snug tracking-tight text-slate-900 sm:text-3xl">
              {FEATURED_STORY.title}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {FEATURED_STORY.excerpt}
            </p>

            <div className="mt-6 flex items-center justify-between border-t border-slate-200/70 pt-5">
              <span className="text-xs text-slate-500">{FEATURED_STORY.date}</span>
              <Link
                href={FEATURED_STORY.shopHref}
                className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-slate-900 transition hover:text-mayra-orange"
              >
                {FEATURED_STORY.shopLabel}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                />
              </Link>
            </div>
          </div>
        </article>

        {/* Stories Grid */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-7">
          {STORIES.map((story) => (
            <article
              key={story.slug}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.03)] transition hover:border-slate-300/90"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <Image
                  src={story.image}
                  alt={story.imageAlt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em]">
                  <span className="text-mayra-orange">{story.category}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-500">{story.readTime}</span>
                </div>

                <h3 className="mt-2 font-serif text-lg font-normal leading-snug tracking-tight text-slate-900">
                  {story.title}
                </h3>

                <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {story.excerpt}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <span className="text-[11px] text-slate-500">{story.date}</span>
                  <Link
                    href={story.shopHref}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-800 transition hover:text-mayra-orange"
                  >
                    {story.shopLabel}
                    <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <SiteFooter categories={categories} />
    </main>
  );
}
