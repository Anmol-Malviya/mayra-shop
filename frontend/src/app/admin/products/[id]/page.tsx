"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { adminApi } from "@/components/admin/adminApi";
import { ErrorBanner, LoadingSkeleton, PageHeader, btnSecondaryCls } from "@/components/admin/AdminUI";
import { ProductForm, type ProductFormData } from "@/components/admin/ProductForm";

export default function EditAdminProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { getToken } = useAuth();
  const [product, setProduct] = useState<ProductFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const res = await adminApi<ProductFormData>(`/admin/products/${id}`, { token });
    if (!res.ok || !res.data) setError(res.error ?? "Product not found.");
    else setProduct(res.data);
    setLoading(false);
  }, [getToken, id]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title={product ? `Edit: ${product.name}` : "Edit Product"}
        description={`Product ID: ${id}`}
        actions={
          <Link href="/admin/products" className={btnSecondaryCls}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
        }
      />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? <LoadingSkeleton rows={6} /> : product ? <ProductForm mode="edit" initial={product} /> : null}
    </div>
  );
}
