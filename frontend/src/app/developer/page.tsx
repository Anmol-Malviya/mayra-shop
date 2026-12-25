import Link from "next/link";
import { Globe, ArrowLeft } from "lucide-react";

export default function DeveloperPanelPage() {
  return (
    <div className="min-h-screen bg-[#FAF6F1] px-4 py-10 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-stone-500 transition hover:text-mayra-orange"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Storefront
        </Link>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">Developer Panel</p>
          <h1 className="mt-1 text-3xl font-semibold text-[#141414]">Developer Tools</h1>
          <p className="mt-1 text-sm text-stone-600">
            Technical tools separated from the business admin console.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/developer/seo"
            className="rounded-xl border border-[#EAE1D8] bg-white p-6 transition hover:border-mayra-orange/50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFF3EB] text-mayra-orange">
              <Globe className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-sm font-semibold text-[#141414]">SEO Overview</h2>
            <p className="mt-1 text-xs text-stone-500">
              Audit meta titles and descriptions across products and CMS pages.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
