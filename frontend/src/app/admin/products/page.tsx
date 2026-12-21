import Link from "next/link";
import { Plus } from "lucide-react";
import { Navbar } from "@/components/showroom/Navbar";

export default function AdminProductsPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">
              Admin Console
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">Product Management</h1>
          </div>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 rounded-lg bg-mayra-orange px-4 py-2 text-sm font-medium text-white transition hover:bg-mayra-orange-deep"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            New Product
          </Link>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200/70 bg-white p-5 sm:p-8">
          <h2 className="text-base font-semibold text-slate-900">Protected Admin Endpoint</h2>
          <p className="mt-2 break-words text-sm text-slate-600">
            Admin product listing, creation, editing, status changes, and archival connect to{" "}
            <code className="break-all rounded bg-slate-100 px-1.5 py-0.5 text-xs sm:break-normal">/api/v1/admin/products</code>{" "}
            with server-enforced Clerk authentication and RBAC permissions.
          </p>
          <p className="mt-3 break-words text-xs text-slate-500">
            Configure <code className="break-all rounded bg-slate-100 px-1 py-0.5 sm:break-normal">CLERK_SECRET_KEY</code>,{" "}
            <code className="break-all rounded bg-slate-100 px-1 py-0.5 sm:break-normal">MONGODB_URI</code>, and{" "}
            <code className="break-all rounded bg-slate-100 px-1 py-0.5 sm:break-normal">CLOUDINARY_*</code> in{" "}
            <code className="break-all rounded bg-slate-100 px-1 py-0.5 sm:break-normal">backend/.env</code> to enable live admin operations.
          </p>
        </div>
      </main>
    </div>
  );
}
