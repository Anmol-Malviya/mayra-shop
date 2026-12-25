import Link from "next/link";
import type { Category } from "@/lib/types";

interface SiteFooterProps {
  categories: Category[];
}

export function SiteFooter({ categories }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-mayra-orange/20 bg-[#141414] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              href="/"
              className="inline-block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mayra-orange"
            >
              <img
                src="/brand/mayra-logo.png"
                alt="MAYRA ETHNIC"
                className="h-14 w-auto object-contain"
              />
            </Link>
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-white/70">
              Contemporary silhouettes and traditional Indian craftsmanship for festive occasions,
              weddings, and everyday elegance.
            </p>
          </div>

          {/* Shop & Categories */}
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-mayra-orange">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <Link
                  href="/shop"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/#collections"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  Collections
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat._id}>
                  <Link
                    href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                    className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Brand & Support */}
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-mayra-orange">
              MAYRA ETHNIC
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <Link
                  href="/about"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/journal"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  Journal
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-mayra-orange">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <Link
                  href="/account"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  My Account
                </Link>
              </li>
              <li>
                <Link
                  href="/account/orders"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  Orders &amp; Tracking
                </Link>
              </li>
              <li>
                <Link
                  href="/account/wishlist"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  Wishlist
                </Link>
              </li>
              <li>
                <Link
                  href="/account/addresses"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  Saved Addresses
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row sm:items-center">
          <p>&copy; {year} MAYRA ETHNIC. All rights reserved.</p>
          <p className="uppercase tracking-[0.18em] text-white/45">Men&apos;s Ethnic Fashion</p>
        </div>
      </div>
    </footer>
  );
}
