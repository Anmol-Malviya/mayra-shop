import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, MessageCircle, Scissors, ShieldCheck, Sparkles } from "lucide-react";
import { Navbar } from "@/components/showroom/Navbar";
import { SiteFooter } from "@/components/home/SiteFooter";
import { fetchCategories } from "@/lib/api";

export const metadata = {
  title: "About — MAYRA ETHNIC",
  description:
    "Discover the story, craftsmanship, and modern menswear tailoring behind MAYRA ETHNIC.",
};

const PILLARS = [
  {
    icon: Scissors,
    title: "Precision Tailoring",
    description:
      "Every silhouette is proportioned for a clean shoulder line, effortless movement, and confident posture across long celebrations.",
  },
  {
    icon: Sparkles,
    title: "Heritage Craft",
    description:
      "We pair refined Indian embroidery, woven jacquards, and silk blends with restrained modern palettes built to stay timeless.",
  },
  {
    icon: ShieldCheck,
    title: "Personal Styling",
    description:
      "From selecting a wedding sherwani to layering a festive Nehru jacket, our team helps you coordinate every detail with ease.",
  },
];

const SIGNATURE_LINES = [
  {
    title: "Wedding & Sherwanis",
    description:
      "Heirloom silhouettes crafted for pheras, receptions, and grand family ceremonies.",
    image: "/collections/collection-royal-wedding.webp",
    imageAlt: "MAYRA ETHNIC royal wedding sherwani collection",
    href: "/shop?category=sherwanis",
  },
  {
    title: "Festive Kurtas & Bandis",
    description:
      "Breathable, vibrant edits designed for Diwali, sangeet nights, and intimate gatherings.",
    image: "/collections/collection-festive.webp",
    imageAlt: "MAYRA ETHNIC festive kurta collection",
    href: "/shop?category=kurtas",
  },
];

export default async function AboutPage() {
  const categories = await fetchCategories();

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        {/* Hero Split */}
        <div className="grid items-center gap-8 border-b border-slate-200/70 pb-12 lg:grid-cols-2 lg:gap-14 lg:pb-16">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-mayra-orange">
              Our Story
            </p>
            <h1 className="mt-2 font-serif text-3xl font-normal leading-tight tracking-tight text-slate-900 sm:text-5xl">
              About <span className="text-mayra-orange">MAYRA ETHNIC</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              MAYRA ETHNIC brings together contemporary silhouettes and traditional Indian craftsmanship for festive occasions, weddings, and everyday elegance.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
              Born in Indore, our showroom and online store are built around a simple idea: men&apos;s ethnicwear should feel sharp, comfortable, and thoughtfully curated without unnecessary clutter.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="group inline-flex items-center gap-2 rounded-lg bg-mayra-orange px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#e54b00]"
              >
                Explore the Shop
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </Link>
              <Link
                href="/#collections"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-slate-800 transition hover:border-mayra-orange hover:text-mayra-orange"
              >
                View Collections
              </Link>
            </div>
          </div>

          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <Image
              src="/backgrounds/hero-showroom-bg.webp"
              alt="MAYRA ETHNIC showroom interior"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
          </div>
        </div>

        {/* Brand Pillars */}
        <div className="py-12 lg:py-16">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-mayra-orange">
              What Defines Us
            </p>
            <h2 className="mt-2 font-serif text-2xl font-normal tracking-tight text-slate-900 sm:text-3xl">
              Crafted for modern celebrations
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3 lg:gap-7">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-xl border border-slate-200/70 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.03)]"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-mayra-orange/25 bg-mayra-orange/5 text-mayra-orange">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-4 font-serif text-xl font-normal text-slate-900">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Signature Lines */}
        <div className="border-t border-slate-200/70 py-12 lg:py-16">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-7">
            {SIGNATURE_LINES.map((line) => (
              <Link
                key={line.title}
                href={line.href}
                className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100"
              >
                <Image
                  src={line.image}
                  alt={line.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
                  <div>
                    <h3 className="font-serif text-2xl font-normal text-white">
                      {line.title}
                    </h3>
                    <p className="mt-1 max-w-sm text-xs leading-relaxed text-white/80 sm:text-sm">
                      {line.description}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white backdrop-blur-sm transition group-hover:border-mayra-orange group-hover:bg-mayra-orange">
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Contact / Showroom Strip */}
        <div className="rounded-2xl border border-slate-200/70 bg-[#FAF7F4] p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-mayra-orange">
                Visit &amp; Connect
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-normal text-slate-900">
                Experience MAYRA ETHNIC
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Reach out for sizing guidance, custom styling, or showroom inquiries.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 text-xs font-medium text-slate-800">
                <MapPin className="h-4 w-4 text-mayra-orange" strokeWidth={1.75} />
                Indore, India
              </span>
              <a
                href="https://wa.me/917987837169"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 transition hover:border-mayra-orange hover:text-mayra-orange"
              >
                <MessageCircle className="h-4 w-4 text-mayra-orange" strokeWidth={1.75} />
                WhatsApp
              </a>
              <a
                href="mailto:mayrashopweb@gmail.com"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 transition hover:border-mayra-orange hover:text-mayra-orange"
              >
                <Mail className="h-4 w-4 text-mayra-orange" strokeWidth={1.75} />
                mayrashopweb@gmail.com
              </a>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter categories={categories} />
    </main>
  );
}
