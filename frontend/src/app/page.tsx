import { fetchProducts } from "@/lib/api";
import { FashionShowcase } from "@/components/showroom/FashionShowcase";

export const revalidate = 300;

export default async function HomePage() {
  const products = await fetchProducts({ featured: "true", limit: "6" });
  return <FashionShowcase products={products} />;
}
