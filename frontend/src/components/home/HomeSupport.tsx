import Link from "next/link";
import { ArrowRight, HelpCircle, MessageSquare, Package } from "lucide-react";

const SUPPORT_ITEMS = [
  {
    href: "/faq",
    title: "Frequently Asked Questions",
    description: "Find answers on payment security and checking your order status.",
    action: "Visit FAQ",
    Icon: HelpCircle,
  },
  {
    href: "/contact",
    title: "Customer Support",
    description: "Reach out for order support, sizing help, or showroom inquiries.",
    action: "Contact Us",
    Icon: MessageSquare,
  },
  {
    href: "/account/orders",
    title: "Order Tracking",
    description: "View your order history, payment confirmation, and status updates.",
    action: "View Orders",
    Icon: Package,
  },
];

export function HomeSupport() {
  return (
    <section
      aria-labelledby="home-support-heading"
      className="border-t border-slate-200/70 bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mayra-orange">
            Assistance
          </p>
          <h2
            id="home-support-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-mayra-ink sm:text-3xl"
          >
            Customer Support
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {SUPPORT_ITEMS.map(({ href, title, description, action, Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/70 bg-[#FFF8F2]/50 p-6 transition duration-300 hover:border-mayra-orange/40 hover:bg-[#FFF8F2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-mayra-orange/20 bg-white text-mayra-orange">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <h3 className="mt-4 text-base font-semibold text-mayra-ink transition group-hover:text-mayra-orange">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-slate-700 transition group-hover:text-mayra-orange">
                {action}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
