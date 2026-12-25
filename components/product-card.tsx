"use client";

import Image from "next/image";
import Link from "next/link";
import { HeartIcon, ShoppingBagIcon, StarIcon } from "@/components/icons";
import type { Product } from "@/lib/types";

type ProductCardProps = {
  product: Product;
  saved: boolean;
  inBag?: boolean;
  adding?: boolean;
  togglingWishlist?: boolean;
  onAddToBag: (e: React.MouseEvent, product: Product) => void;
  onToggleWishlist: (e: React.MouseEvent, product: Product) => void;
  animationDelayMs?: number;
};

export function ProductCard({
  product,
  saved,
  inBag = false,
  adding = false,
  togglingWishlist = false,
  onAddToBag,
  onToggleWishlist,
  animationDelayMs = 0,
}: ProductCardProps) {
  const price = Number(product.price);
  const compareAt = product.compareAtPrice
    ? Number(product.compareAtPrice)
    : null;
  const savings = compareAt && compareAt > price ? compareAt - price : null;
  const discountPct =
    savings && compareAt ? Math.round((savings / compareAt) * 100) : null;
  const stock = product.stock;
  const outOfStock = stock !== undefined && stock <= 0;
  const lowStock = stock !== undefined && stock > 0 && stock <= 5;
  const href = `/products/${product.slug || product.id}`;
  const reviewCount = product.reviewCount ?? 0;
  const avgRating = Number(product.averageRating ?? 0);

  return (
    <article
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-solid shadow-2xs transition-all duration-300 hover:border-border-strong hover:shadow-lg animate-fade-up"
      style={
        animationDelayMs ? { animationDelay: `${animationDelayMs}ms` } : undefined
      }
    >
      {/* Image Stage */}
      <Link
        href={href}
        className="relative block aspect-square w-full overflow-hidden bg-surface-muted border-b border-border"
      >
        {product.imageUrl ? (
          <>
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              unoptimized
              className={`object-cover transition-all duration-700 ease-out group-hover:scale-105 ${
                product.images?.[1] ? "group-hover:opacity-0" : ""
              }`}
            />
            {product.images?.[1] && (
              <Image
                src={product.images[1]}
                alt={`${product.name} alternate angle`}
                fill
                unoptimized
                className="object-cover opacity-0 transition-all duration-700 ease-out group-hover:scale-105 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center font-mono text-xs text-text-subtle">
            {product.sku}
          </div>
        )}

        {/* Sale & Stock Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {savings && discountPct && (
            <span className="inline-flex items-center rounded-md bg-accent px-2 py-0.5 font-mono text-[10px] font-semibold text-accent-fg shadow-xs">
              Save ${savings.toFixed(0)} ({discountPct}%)
            </span>
          )}
          {outOfStock && (
            <span className="inline-flex items-center rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
              Sold out
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          disabled={togglingWishlist}
          onClick={(e) => onToggleWishlist(e, product)}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute top-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all cursor-pointer ${
            saved
              ? "border-accent bg-accent text-accent-fg"
              : "border-white/25 bg-black/45 text-white hover:bg-accent hover:text-accent-fg hover:border-accent"
          }`}
        >
          <HeartIcon className="h-3.5 w-3.5" filled={saved} />
        </button>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] text-text-subtle">
          <span className="truncate font-medium">
            {product.brand || product.category?.name || product.sku}
          </span>
          {stock !== undefined && (
            <span
              className={`inline-flex items-center gap-1 shrink-0 font-medium ${
                outOfStock
                  ? "text-rose-500"
                  : lowStock
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-accent-text"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  outOfStock
                    ? "bg-rose-500"
                    : lowStock
                      ? "bg-amber-500"
                      : "bg-accent"
                }`}
              />
              {outOfStock
                ? "Out of stock"
                : lowStock
                  ? `Only ${stock} left`
                  : "In stock"}
            </span>
          )}
        </div>

        <Link
          href={href}
          className="mt-1.5 text-sm font-semibold tracking-tight text-text group-hover:text-accent-text transition-colors line-clamp-1"
        >
          {product.name}
        </Link>

        {/* Compact Star Rating Row */}
        <div className="mt-1.5 flex items-center gap-1 text-[11px]">
          <div className="flex items-center gap-0.5 text-accent-text">
            {[1, 2, 3, 4, 5].map((s) => (
              <StarIcon
                key={s}
                className="h-3 w-3"
                filled={reviewCount > 0 && s <= Math.round(avgRating)}
              />
            ))}
          </div>
          {reviewCount > 0 ? (
            <span className="font-mono text-text-subtle">
              {avgRating.toFixed(1)} ({reviewCount})
            </span>
          ) : (
            <span className="text-text-subtle">No reviews yet</span>
          )}
        </div>

        {/* Price Row */}
        <div className="mt-3 flex items-baseline gap-2 font-mono tabular-nums">
          <span className="text-base font-bold text-text">
            ${price.toFixed(2)}
          </span>
          {compareAt && compareAt > price && (
            <span className="text-xs text-text-subtle line-through">
              ${compareAt.toFixed(2)}
            </span>
          )}
        </div>

        {/* Always-visible Add to Bag CTA */}
        <div className="mt-4 pt-3 border-t border-border">
          <button
            type="button"
            disabled={inBag || adding || !product.inventoryId || outOfStock}
            onClick={(e) => onAddToBag(e, product)}
            className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold capitalize transition-all ${
              inBag
                ? "border-brand/30 bg-accent-soft text-accent-text cursor-default"
                : "border-border bg-surface-muted/70 text-text hover:bg-accent hover:text-accent-fg hover:border-accent active:scale-[0.98] disabled:opacity-45 disabled:hover:bg-surface-muted/70 disabled:hover:text-text disabled:hover:border-border cursor-pointer"
            }`}
          >
            <ShoppingBagIcon className="h-3.5 w-3.5" />
            {inBag
              ? "In Bag"
              : adding
                ? "Adding..."
                : outOfStock
                  ? "Out Of Stock"
                  : "Add To Bag"}
          </button>
        </div>
      </div>
    </article>
  );
}
