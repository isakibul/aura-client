"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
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
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setActiveImage(0);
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
  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : product.imageUrl
        ? [product.imageUrl]
        : [];
  const safeIndex = activeImage < gallery.length ? activeImage : 0;
  const currentImage = gallery[safeIndex] ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text mb-6 transition-colors"
      >
        ← Back to catalog
      </Link>

      <div className="grid gap-12 lg:grid-cols-12 items-start animate-fade-up">
        <div className="lg:col-span-6 space-y-3">
          <div className="glass-card overflow-hidden rounded-3xl p-2 shadow-lg">
            <div className="group relative aspect-square w-full overflow-hidden rounded-2xl bg-surface-muted">
              {currentImage ? (
                <Image
                  key={currentImage}
                  src={currentImage}
                  alt={`${product.name} — view ${safeIndex + 1}`}
                  fill
                  unoptimized
                  className="object-cover transition-opacity duration-300"
                />
              ) : (
                <div className="flex h-full items-center justify-center font-mono text-sm text-text-subtle">
                  {product.sku}
                </div>
              )}

              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setActiveImage((i) => (i - 1 + gallery.length) % gallery.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-md opacity-0 transition-opacity group-hover:opacity-100 hover:bg-accent hover:text-accent-fg hover:border-accent cursor-pointer"
                  >
                    <ChevronLeftIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() =>
                      setActiveImage((i) => (i + 1) % gallery.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-md opacity-0 transition-opacity group-hover:opacity-100 hover:bg-accent hover:text-accent-fg hover:border-accent cursor-pointer"
                  >
                    <ChevronRightIcon className="h-4 w-4" />
                  </button>
                  <span className="absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 font-mono text-[11px] text-white backdrop-blur-md tabular-nums">
                    {safeIndex + 1} / {gallery.length}
                  </span>
                </>
              )}
            </div>
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-3 gap-3">
              {gallery.map((src, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    aria-label={`View angle ${idx + 1}`}
                    aria-pressed={isActive}
                    className={`relative aspect-square overflow-hidden rounded-xl border bg-surface-muted transition-all cursor-pointer ${
                      isActive
                        ? "border-brand ring-2 ring-brand/40 opacity-100"
                        : "border-border opacity-65 hover:opacity-100 hover:border-border-strong"
                    }`}
                  >
                    <Image
                      src={src}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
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
