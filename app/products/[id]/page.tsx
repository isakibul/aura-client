import type { Metadata } from "next";
import { ProductDetailClient } from "./product-detail-client";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081/api";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const res = await fetch(`${API_URL}/products/${encodeURIComponent(id)}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) {
      return { title: "Product | Aura Shop" };
    }
    const product = (await res.json()) as {
      name: string;
      description?: string | null;
      imageUrl?: string | null;
      price: number;
    };
    const title = `${product.name} — $${Number(product.price).toFixed(0)} | Aura Shop`;
    const description =
      product.description || `Shop ${product.name} at Aura Shop.`;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        ...(product.imageUrl ? { images: [product.imageUrl] } : {}),
      },
    };
  } catch {
    return { title: "Product | Aura Shop" };
  }
}

export default async function ProductDetailsPage({ params }: PageProps) {
  const { id } = await params;
  return <ProductDetailClient productId={id} />;
}
