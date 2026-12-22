import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader, btnSecondaryCls } from "@/components/admin/AdminUI";
import { ProductForm } from "@/components/admin/ProductForm";

export default function NewAdminProductPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Create Product"
        description="Add a new garment, variants, media assets, pricing, and SEO metadata."
        actions={
          <Link href="/admin/products" className={btnSecondaryCls}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
        }
      />
      <ProductForm mode="create" />
    </div>
  );
}
