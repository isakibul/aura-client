"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  StarIcon,
  TrashIcon,
} from "@/components/icons";
import { ProductDetailsSkeleton } from "@/components/page-skeletons";
import { Badge, btnPrimaryCls, btnSecondaryCls, inputCls } from "@/components/ui";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { useWishlist } from "@/context/wishlist-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Product, Review, ReviewSummary } from "@/lib/types";

export function ProductDetailClient({ productId }: { productId: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const user = !session?.error ? (session?.user ?? null) : null;
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  // Review form
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  const loadReviews = useCallback(async (id: string) => {
    try {
      const res = await apiRequest<{ data: Review[]; summary: ReviewSummary }>(
        `/products/${id}/reviews`,
      );
      setReviews(res.data || []);
      setReviewSummary(res.summary || null);
    } catch {
      // Ignore silent review error
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setActiveImage(0);
      try {
        const res = await apiRequest<Product>(`/products/${productId}`);
        setProduct(res);
        void loadReviews(res.id);
      } catch (error) {
        showToast(
          error instanceof ApiError ? error.message : "Product not found",
          "error",
        );
      } finally {
        setLoading(false);
      }
    };

    if (!productId) return;
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [productId, showToast, loadReviews]);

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

  const handleToggleWishlist = async () => {
    if (!product) return;
    if (!user) {
      showToast("Sign in to save items to your wishlist", "info");
      return;
    }
    try {
      const added = await toggleWishlist(product.id);
      showToast(
        added ? "Saved to your wishlist" : "Removed from wishlist",
        "success",
      );
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to update wishlist",
        "error",
      );
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!product || !user) return;
    setSavingReview(true);
    try {
      await apiRequest(`/products/${product.id}/reviews`, {
        method: "POST",
        body: {
          rating,
          title: reviewTitle.trim() || null,
          comment: reviewComment.trim() || null,
        },
        auth: true,
      });
      setReviewTitle("");
      setReviewComment("");
      showToast("Review submitted", "success");
      await loadReviews(product.id);
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to submit review",
        "error",
      );
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!product) return;
    try {
      await apiRequest(`/reviews/${reviewId}`, { method: "DELETE", auth: true });
      showToast("Review deleted", "info");
      await loadReviews(product.id);
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to delete review",
        "error",
      );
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
  const price = Number(product.price);
  const compareAt = product.compareAtPrice
    ? Number(product.compareAtPrice)
    : null;
  const discountPct =
    compareAt && compareAt > price
      ? Math.round(((compareAt - price) / compareAt) * 100)
      : null;
  const saved = isWishlisted(product.id);
  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : product.imageUrl
        ? [product.imageUrl]
        : [];
  const safeIndex = activeImage < gallery.length ? activeImage : 0;
  const currentImage = gallery[safeIndex] ?? null;
  const related = product.relatedProducts || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-16">
      <div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted mb-6">
          <Link href="/" className="hover:text-text transition-colors">
            ← Catalog
          </Link>
          {product.category && (
            <>
              <span className="text-border-strong">/</span>
              <span className="text-accent-text font-medium">
                {product.category.name}
              </span>
            </>
          )}
          {product.brand && (
            <>
              <span className="text-border-strong">/</span>
              <span>{product.brand}</span>
            </>
          )}
        </div>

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
                        setActiveImage(
                          (i) => (i - 1 + gallery.length) % gallery.length,
                        )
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
              {discountPct && <Badge tone="accent">Save {discountPct}%</Badge>}
            </div>

            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-text">
                {product.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-2xl font-semibold text-text tabular-nums">
                  ${price.toFixed(2)}
                </span>
                {compareAt && compareAt > price && (
                  <span className="font-mono text-base text-text-subtle line-through tabular-nums">
                    ${compareAt.toFixed(2)}
                  </span>
                )}
                {reviewSummary && reviewSummary.count > 0 && (
                  <a
                    href="#reviews"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent-text hover:underline"
                  >
                    <StarIcon className="h-3.5 w-3.5" filled />
                    {reviewSummary.average.toFixed(1)} ({reviewSummary.count}{" "}
                    {reviewSummary.count === 1 ? "review" : "reviews"})
                  </a>
                )}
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
                    setQuantity((q) =>
                      stock > 0 ? Math.min(stock, q + 1) : q + 1,
                    )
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

              <button
                type="button"
                onClick={() => void handleToggleWishlist()}
                aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                  saved
                    ? "border-accent bg-accent text-accent-fg"
                    : "border-border bg-surface text-text-muted hover:bg-accent hover:text-accent-fg hover:border-accent"
                }`}
              >
                <HeartIcon className="h-4 w-4" filled={saved} />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 border-t border-border pt-6 text-xs">
              <div className="glass-card rounded-xl p-3.5">
                <div className="font-semibold text-text">Fast dispatch</div>
                <div className="mt-0.5 text-text-muted">Ships within 24 hours</div>
              </div>
              <div className="glass-card rounded-xl p-3.5">
                <div className="font-semibold text-text">Free shipping</div>
                <div className="mt-0.5 text-text-muted">On orders over $100</div>
              </div>
              <div className="glass-card rounded-xl p-3.5">
                <div className="font-semibold text-text">Easy returns</div>
                <div className="mt-0.5 text-text-muted">30-day return policy</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ratings & Reviews */}
      <section id="reviews" className="border-t border-border pt-12 space-y-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2 max-w-sm">
            <h2 className="text-2xl font-semibold tracking-tight text-text">
              Customer{" "}
              <span className="font-editorial font-normal text-accent-text">
                reviews
              </span>
            </h2>
            {reviewSummary && reviewSummary.count > 0 ? (
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-3xl font-semibold text-text">
                    {reviewSummary.average.toFixed(1)}
                  </span>
                  <div>
                    <div className="flex items-center gap-0.5 text-accent-text">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <StarIcon
                          key={s}
                          className="h-4 w-4"
                          filled={s <= Math.round(reviewSummary.average)}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-text-muted">
                      Based on {reviewSummary.count}{" "}
                      {reviewSummary.count === 1 ? "review" : "reviews"}
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5 w-60">
                  {reviewSummary.distribution.map((row) => {
                    const pct =
                      reviewSummary.count > 0
                        ? (row.count / reviewSummary.count) * 100
                        : 0;
                    return (
                      <div
                        key={row.star}
                        className="flex items-center gap-2 text-xs text-text-muted"
                      >
                        <span className="w-6 font-mono">{row.star}★</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right font-mono tabular-nums">
                          {row.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-sm text-text-muted">
                No reviews yet. Be the first to share your thoughts.
              </p>
            )}
          </div>

          <div className="glass-card rounded-2xl p-5 w-full lg:max-w-lg">
            {user ? (
              <form onSubmit={(e) => void handleReviewSubmit(e)} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-text">
                    Write a review
                  </h3>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-0.5 text-accent-text cursor-pointer"
                      >
                        <StarIcon className="h-5 w-5" filled={star <= rating} />
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline (optional)"
                  maxLength={120}
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share build quality, feel, and everyday experience..."
                  maxLength={2000}
                  className={inputCls}
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingReview}
                    className={btnPrimaryCls}
                  >
                    {savingReview ? "Submitting..." : "Submit review"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-text-muted">
                  Sign in to rate and review this product.
                </p>
                <Link href="/login" className={btnSecondaryCls}>
                  Sign in
                </Link>
              </div>
            )}
          </div>
        </div>

        {reviews.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="glass-card rounded-2xl p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-text">
                        {rev.userName}
                      </span>
                      {rev.verifiedPurchase && (
                        <Badge tone="success">Verified purchase</Badge>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-accent-text">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <StarIcon
                          key={s}
                          className="h-3.5 w-3.5"
                          filled={s <= rev.rating}
                        />
                      ))}
                      <span className="ml-1.5 text-[11px] text-text-subtle">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  {user && (user.id === rev.userId || user.role === "ADMIN") && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteReview(rev.id)}
                      aria-label="Delete review"
                      className="rounded-lg p-1.5 text-text-subtle hover:bg-rose-500/10 hover:text-rose-500 transition-colors cursor-pointer"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                {rev.title && (
                  <h4 className="text-sm font-medium text-text">{rev.title}</h4>
                )}
                {rev.comment && (
                  <p className="text-xs text-text-muted leading-relaxed">
                    {rev.comment}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="border-t border-border pt-12 space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-text">
            You may also{" "}
            <span className="font-editorial font-normal text-accent-text">
              like
            </span>
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.slug || item.id}`}
                className="group space-y-3"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-surface-muted transition-all duration-500 group-hover:border-border-strong group-hover:shadow-lg">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono text-xs text-text-subtle">
                      {item.sku}
                    </div>
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-2 px-0.5">
                  <span className="text-sm font-medium text-text group-hover:text-accent-text truncate transition-colors">
                    {item.name}
                  </span>
                  <span className="font-mono text-sm font-medium text-text tabular-nums shrink-0">
                    ${Number(item.price).toFixed(0)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
