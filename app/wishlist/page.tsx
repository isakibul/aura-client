"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { HeartIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { EmptyState, btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { useWishlist } from "@/context/wishlist-context";
import { ApiError } from "@/lib/api";

export default function WishlistPage() {
  const { data: session, status } = useSession();
  const user = !session?.error ? (session?.user ?? null) : null;
  const { items, loading, toggleWishlist } = useWishlist();
  const { addToCart, isInCart } = useCart();
  const { showToast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (status !== "loading" && !user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <p className="text-sm text-text-muted">Sign in to view your saved items.</p>
        <Link href="/login" className={btnPrimaryCls}>
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text">
          Saved{" "}
          <span className="font-editorial font-normal text-accent-text">
            Items
          </span>
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Keep track of objects you love and move them to your bag anytime.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="aspect-[4/5] animate-pulse rounded-2xl border border-border bg-surface-muted"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<HeartIcon className="h-5 w-5" />}
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here for later."
          action={
            <Link href="/" className={btnPrimaryCls}>
              Explore collection
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ product }) => {
            const href = `/products/${product.slug || product.id}`;
            return (
              <article
                key={product.id}
                className="glass-card flex flex-col overflow-hidden rounded-2xl p-2.5 space-y-3"
              >
                <Link
                  href={href}
                  className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-muted"
                >
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-500 hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono text-xs text-text-subtle">
                      {product.sku}
                    </div>
                  )}
                </Link>

                <div className="px-1 space-y-1 flex-1">
                  <Link
                    href={href}
                    className="block text-sm font-medium text-text hover:text-accent-text truncate transition-colors"
                  >
                    {product.name}
                  </Link>
                  <div className="font-mono text-sm font-semibold text-text tabular-nums">
                    ${Number(product.price).toFixed(2)}
                  </div>
                </div>

                <div className="flex items-center gap-2 px-1 pb-1">
                  <button
                    type="button"
                    disabled={
                      isInCart(product.id) ||
                      busyId === product.id ||
                      !product.inventoryId
                    }
                    onClick={async () => {
                      if (isInCart(product.id) || !product.inventoryId) return;
                      setBusyId(product.id);
                      try {
                        await addToCart(product.id, product.inventoryId, 1);
                        showToast(`${product.name} added to bag`, "success");
                      } catch (err) {
                        showToast(
                          err instanceof ApiError ? err.message : "Failed to add",
                          "error",
                        );
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className={`${btnPrimaryCls} flex-1 py-1.5 text-xs`}
                  >
                    <PlusIcon className="h-3.5 w-3.5" />
                    {isInCart(product.id) ? "In Bag" : "Add to bag"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === product.id}
                    aria-label="Remove from wishlist"
                    onClick={async () => {
                      setBusyId(product.id);
                      try {
                        await toggleWishlist(product.id);
                        showToast("Removed from wishlist", "info");
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className={`${btnSecondaryCls} px-2.5 py-1.5`}
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
