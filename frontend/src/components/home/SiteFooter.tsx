import Link from "next/link";
import type { Category } from "@/lib/types";

interface SiteFooterProps {
  categories?: Category[];
}

const FOOTER_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Collections", href: "/#collections" },
  { label: "About", href: "/about" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
  { label: "Orders", href: "/account/orders" },
  { label: "Account", href: "/account" },
];

export function SiteFooter(_props: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-mayra-orange/20 bg-[#141414] text-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-block shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mayra-orange"
            >
              <img
                src="/brand/mayra-logo.png"
                alt="MAYRA ETHNIC"
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="hidden max-w-xs text-xs text-white/60 md:block">
              Contemporary silhouettes &amp; Indian craftsmanship.
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-white/75">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-white/50 sm:flex-row sm:items-center">
          <p>&copy; {year} MAYRA ETHNIC. All rights reserved.</p>
          <p className="uppercase tracking-[0.2em]">Men&apos;s Ethnic Fashion</p>
        </div>
      </div>
    </footer>
  );
}
