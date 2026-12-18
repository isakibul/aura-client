"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductDetailsSkeleton } from "@/components/page-skeletons";
import { Badge, btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Product } from "@/lib/types";

export default function ProductDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiRequest<Product>(`/products/${params.id}`);
        setProduct(res);
      } catch (error) {
        showToast(
          error instanceof ApiError ? error.message : "Product not found",
          "error",
        );
      } finally {
        setLoading(false);
      }
    };

    if (!params.id) return;
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [params.id, showToast]);

  const handleAdd = async (goToCart = false) => {
    if (!product?.inventoryId) {
      showToast("Inventory is not available for this item", "error");
      return;
    }

    setSubmitting(true);
    try {
      await addToCart(product.id, product.inventoryId, quantity);
      showToast(`Added ${quantity} × ${product.name} to your bag`, "success");
      if (goToCart) {
        router.push("/cart");
      }
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to add to bag",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <ProductDetailsSkeleton />;

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 space-y-4">
        <h1 className="text-lg font-semibold text-text">Product not found</h1>
        <Link href="/" className={btnSecondaryCls}>
          ← Back to shop
        </Link>
      </div>
    );
  }

  const stock = product.stock ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text mb-6 transition-colors"
      >
        ← Back to catalog
      </Link>

      <div className="grid gap-12 lg:grid-cols-12 items-start animate-fade-up">
        <div className="glass-card lg:col-span-6 overflow-hidden rounded-3xl p-2 shadow-lg">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-surface-muted">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              unoptimized
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-sm text-text-subtle">
              {product.sku}
            </div>
          )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{product.sku}</Badge>
            <Badge tone={stock > 0 ? "success" : "danger"}>
              {stock > 0 ? `${stock} in stock` : "Out of stock"}
            </Badge>
          </div>

          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-text">
              {product.name}
            </h1>
            <div className="mt-3 font-mono text-2xl font-semibold text-text tabular-nums">
              ${Number(product.price).toFixed(2)}
            </div>
          </div>

          <p className="text-sm text-text-muted leading-relaxed">
            {product.description || "Precision-crafted essential ready to ship."}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-lg border border-border bg-surface">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-sm font-medium text-text-muted hover:text-text cursor-pointer"
              >
                −
              </button>
              <span className="px-4 font-mono text-sm font-medium text-text tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => (stock > 0 ? Math.min(stock, q + 1) : q + 1))
                }
                className="px-3.5 py-2.5 text-sm font-medium text-text-muted hover:text-text cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleAdd(false)}
              disabled={submitting || stock <= 0 || !product.inventoryId}
              className={`${btnSecondaryCls} flex-1 py-2.5`}
            >
              {submitting ? "Adding..." : "Add to bag"}
            </button>

            <button
              type="button"
              onClick={() => void handleAdd(true)}
              disabled={submitting || stock <= 0 || !product.inventoryId}
              className={`${btnPrimaryCls} flex-1 py-2.5`}
            >
              Buy now
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 border-t border-border pt-6 text-xs">
            <div className="glass-card rounded-xl p-3.5">
              <div className="font-semibold text-text">Fast dispatch</div>
              <div className="mt-0.5 text-text-muted">Ships within 24 hours</div>
            </div>
            <div className="glass-card rounded-xl p-3.5">
              <div className="font-semibold text-text">Free shipping</div>
              <div className="mt-0.5 text-text-muted">Express delivery included</div>
            </div>
            <div className="glass-card rounded-xl p-3.5">
              <div className="font-semibold text-text">Easy returns</div>
              <div className="mt-0.5 text-text-muted">30-day return policy</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
