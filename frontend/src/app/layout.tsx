import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "MAYRA ETHNIC — Premium Men's Ethnic Fashion & Showroom",
    template: "%s | MAYRA ETHNIC",
  },
  description:
    "Explore MAYRA ETHNIC: an interactive men's ethnic fashion showroom and online store featuring kurtas, festive wear, and wedding collections.",
  openGraph: {
    title: "MAYRA ETHNIC — Premium Men's Ethnic Fashion",
    description:
      "Interactive men's ethnic fashion showroom and online store for kurtas, festive wear, and wedding attire.",
    type: "website",
    siteName: "MAYRA ETHNIC",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body className="min-h-screen bg-white text-slate-900 font-sans antialiased" suppressHydrationWarning>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
