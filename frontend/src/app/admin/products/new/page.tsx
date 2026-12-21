import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";

export default function NewAdminProductPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200/80 pb-5">
          <Link href="/admin/products" className="text-xs font-medium text-mayra-orange hover:underline">
            ← Back to Products
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">Create Product</h1>
          <p className="mt-1 break-words text-sm text-slate-500">
            Submits validated payloads to <code className="break-all rounded bg-slate-100 px-1 text-xs sm:break-normal">POST /api/v1/admin/products</code>.
          </p>
        </div>

        <form className="mt-8 space-y-5 rounded-2xl border border-slate-200/70 bg-white p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">Name</label>
              <input
                type="text"
                required
                placeholder="Product name"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-mayra-orange"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">SKU</label>
              <input
                type="text"
                required
                placeholder="MAYRA-KUR-001"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-mayra-orange"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">Slug</label>
              <input
                type="text"
                required
                placeholder="ivory-embroidered-kurta"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-mayra-orange"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">Category</label>
              <input
                type="text"
                required
                placeholder="kurtas"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-mayra-orange"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">Description</label>
            <textarea
              rows={4}
              required
              placeholder="Verified product description"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-mayra-orange"
            />
          </div>

          <p className="break-words rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            Authentication & signed Cloudinary upload require <code className="break-all font-mono sm:break-normal">CLERK_SECRET_KEY</code> and{" "}
            <code className="break-all font-mono sm:break-normal">CLOUDINARY_*</code> environment variables.
          </p>
        </form>
      </main>
    </div>
  );
}
