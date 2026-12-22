import Link from "next/link";
import { ArrowRight, FileText, Globe, Image as ImageIcon, Info } from "lucide-react";
import { Card, PageHeader } from "@/components/admin/AdminUI";

export default function AdminContentHubPage() {
  const modules = [
    {
      title: "Homepage Banners",
      desc: "Manage scheduled promotional banners with signed Cloudinary image uploads.",
      href: "/admin/banners",
      icon: ImageIcon,
    },
    {
      title: "Content Pages",
      desc: "Create and publish CMS pages (e.g. brand-story) with publish SEO validation.",
      href: "/admin/pages",
      icon: FileText,
    },
    {
      title: "SEO Auditor",
      desc: "Inspect missing SEO titles, meta descriptions, and canonical URLs across catalogue & CMS.",
      href: "/admin/seo",
      icon: Globe,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="CMS &amp; Merchandising"
        description="Manage backend-supported editorial content without modifying storefront visual identity."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        {modules.map(({ title, desc, href, icon: Icon }) => (
          <Link key={href} href={href} className="group block">
            <Card className="flex h-full flex-col p-5 transition hover:border-mayra-orange/50">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFF3EB] text-mayra-orange">
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h2 className="mt-4 text-sm font-semibold text-[#141414] group-hover:text-mayra-orange">
                {title}
              </h2>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-stone-500">{desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-mayra-orange">
                Open <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Card>
          </Link>
        ))}
      </div>
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>SRS Note:</strong> Only <code>pages</code> and <code>banners</code> CMS APIs are currently implemented on the backend. Dedicated navigation-menu, FAQ-item, and homepage section-order APIs are pending backend implementation.
        </p>
      </div>
    </div>
  );
}
