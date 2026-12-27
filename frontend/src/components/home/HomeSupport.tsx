import Link from "next/link";
import { ArrowRight, HelpCircle, MessageSquare, Package } from "lucide-react";

const SUPPORT_ITEMS = [
  {
    icon: HelpCircle,
    eyebrow: "01",
    title: "Frequently Asked Questions",
    description: "Clear answers on payments, sizing guides, alterations, and care instructions.",
    cta: "Visit FAQ",
    href: "/faq",
  },
  {
    icon: MessageSquare,
    eyebrow: "02",
    title: "Concierge & Sizing",
    description: "Direct assistance for custom fits, wedding styling, or showroom appointments.",
    cta: "Contact Us",
    href: "/contact",
  },
  {
    icon: Package,
    eyebrow: "03",
    title: "Order Tracking",
    description: "Review your order history, payment confirmation, and live dispatch updates.",
    cta: "View Orders",
    href: "/account/orders",
  },
];

export function HomeSupport() {
  return (
    <section
      id="support"
      aria-labelledby="support-heading"
      className="border-t border-slate-200/70 bg-white py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#FF5500]">
              Assistance
            </p>
            <h2
              id="support-heading"
              className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl"
            >
              Customer <span className="text-[#FF5500]">Support</span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-slate-500">
            Dedicated help before, during, and after your order.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {SUPPORT_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex h-full flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF5500]/40 hover:shadow-[0_12px_32px_rgba(255,85,0,0.06)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-[#FF5500] transition-colors duration-200 group-hover:border-[#FF5500]/30 group-hover:bg-[#FF5500]/5">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    </span>
                    <span className="font-mono text-[11px] font-medium text-slate-400">
                      {item.eyebrow}
                    </span>
                  </div>

                  <h3 className="mt-5 text-[15px] font-semibold tracking-tight text-slate-900 transition-colors group-hover:text-[#FF5500]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700 transition-colors group-hover:text-[#FF5500]">
                  <span>{item.cta}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    strokeWidth={1.75}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
