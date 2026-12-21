import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";

interface AdminProductDetailProps {
  params: Promise<{ id: string }>;
}

export default async function AdminProductDetailPage({ params }: AdminProductDetailProps) {
  const { id } = await params;
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <Link href="/admin/products" className="text-xs font-medium text-mayra-orange hover:underline">
          ← Back to Products
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Edit Product</h1>
        <p className="mt-2 break-words text-sm text-slate-500">
          Product ID: <code className="break-all rounded bg-slate-100 px-1.5 py-0.5 text-xs">{id}</code>
        </p>
        <p className="mt-4 break-words rounded-xl border border-slate-200/70 bg-slate-50 p-4 text-xs text-slate-600">
          Connects to <code className="break-all font-mono">GET/PATCH/DELETE /api/v1/admin/products/{id}</code> with Clerk JWT &amp; RBAC verification.
        </p>
      </main>
    </div>
  );
}
