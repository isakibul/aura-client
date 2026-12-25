"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ShoppingBagIcon, TrashIcon } from "@/components/icons";
import { CartPageSkeleton, Skeleton } from "@/components/page-skeletons";
import { EmptyState, btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Product } from "@/lib/types";

export default function CartPage() {
  const {
    items,
    loading: cartLoading,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { showToast } = useToast();

  const [productMap, setProductMap] = useState<Record<string, Product>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    const loadDetails = async () => {
      const missing = items.filter((item) => !productMap[item.productId]);
      if (missing.length === 0) return;

      const results = await Promise.allSettled(
        missing.map((item) =>
          apiRequest<Product>(`/products/${item.productId}`),
        ),
      );

      const next: Record<string, Product> = {};
      results.forEach((result) => {
        if (result.status === "fulfilled") {
          next[result.value.id] = result.value;
        }
      });

      if (Object.keys(next).length > 0) {
        setProductMap((prev) => ({ ...prev, ...next }));
      }
    };

    void loadDetails();
  }, [items, productMap]);

  const subtotal = items.reduce((sum, item) => {
    const product = productMap[item.productId];
    return sum + (product ? Number(product.price) * item.quantity : 0);
  }, 0);

  const handleQty = async (productId: string, nextQty: number) => {
    setBusyId(productId);
    try {
      if (nextQty <= 0) {
        await removeItem(productId);
        showToast("Item removed from bag", "info");
      } else {
        await updateQuantity(productId, nextQty);
      }
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to update bag",
        "error",
      );
    } finally {
      setBusyId(null);
    }
  };

  if (cartLoading && items.length === 0) return <CartPageSkeleton />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">
            Shopping Bag
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Review your items before proceeding to checkout.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 transition-colors cursor-pointer"
          >
            Clear bag
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBagIcon className="h-5 w-5" />}
          title="Your bag is empty"
          description="Browse our catalog to add products to your shopping bag."
          action={
            <Link href="/" className={btnPrimaryCls}>
              Browse catalog
            </Link>
          }
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {items.map((item) => {
              const product = productMap[item.productId];
              const price = product ? Number(product.price) : 0;

              return (
                <div
                  key={item.productId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4 shadow-2xs"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {!product ? (
                      <Skeleton className="h-16 w-16 shrink-0 rounded-xl" />
                    ) : (
                      product.imageUrl && (
                        <Link
                          href={`/products/${item.productId}`}
                          className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted"
                        >
                          <Image
                            src={product.imageUrl}
                            alt={product.name}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </Link>
                      )
                    )}
                    <div className="min-w-0">
                      {!product ? (
                        <div className="space-y-2">
                          <Skeleton className="h-3 w-20" />
                          <Skeleton className="h-4 w-40" />
                        </div>
                      ) : (
                        <>
                          <Link
                            href={`/products/${item.productId}`}
                            className="block truncate text-sm font-semibold text-text hover:text-accent-text"
                          >
                            {product.name}
                          </Link>
                          <div className="font-mono text-xs text-text-subtle mt-0.5">
                            {product.sku} · ${price.toFixed(2)} each
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="inline-flex items-center rounded-lg border border-border bg-bg">
                      <button
                        type="button"
                        disabled={busyId === item.productId}
                        onClick={() =>
                          void handleQty(item.productId, item.quantity - 1)
                        }
                        className="px-3 py-1.5 text-sm text-text-muted hover:text-text cursor-pointer"
                      >
                        −
                      </button>
                      <span className="px-2.5 font-mono text-xs font-medium text-text tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === item.productId}
                        onClick={() =>
                          void handleQty(item.productId, item.quantity + 1)
                        }
                        className="px-3 py-1.5 text-sm text-text-muted hover:text-text cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <div className="w-20 text-right font-mono text-sm font-semibold text-text tabular-nums">
                      ${(price * item.quantity).toFixed(2)}
                    </div>

                    <button
                      type="button"
                      disabled={busyId === item.productId}
                      onClick={() => void handleQty(item.productId, 0)}
                      aria-label="Remove item"
                      className="rounded-lg p-1.5 text-text-subtle hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-border bg-surface-solid p-6 shadow-2xs space-y-5 sticky top-36">
              <h2 className="text-sm font-semibold text-text">Order Summary</h2>

              {/* Free Shipping Progress Bar */}
              <div className="rounded-xl border border-border bg-bg/60 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  {subtotal >= 100 ? (
                    <span className="font-semibold text-accent-text">
                      ✓ Free Express Shipping unlocked
                    </span>
                  ) : (
                    <span className="text-text-muted">
                      Add{" "}
                      <strong className="font-mono text-text">
                        ${(100 - subtotal).toFixed(2)}
                      </strong>{" "}
                      for <strong className="text-accent-text">FREE shipping</strong>
                    </span>
                  )}
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (subtotal / 100) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2.5 border-y border-border py-4 text-sm">
                <div className="flex justify-between text-text-muted">
                  <span>Items</span>
                  <span className="font-mono text-text tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="flex justify-between text-text-muted">
                  <span>Shipping</span>
                  {subtotal >= 100 ? (
                    <span className="font-medium text-accent-text">Free</span>
                  ) : (
                    <span className="font-mono text-text tabular-nums">
                      $10.00
                    </span>
                  )}
                </div>
                <div className="flex justify-between text-text font-semibold text-base pt-2.5 border-t border-border">
                  <span>Estimated Total</span>
                  <span className="font-mono tabular-nums">
                    ${(subtotal + (subtotal >= 100 ? 0 : 10)).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Link
                  href="/checkout"
                  className={`${btnPrimaryCls} w-full py-2.5`}
                >
                  Proceed to checkout
                </Link>
                <Link href="/" className={`${btnSecondaryCls} w-full py-2`}>
                  Continue shopping
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="Clear your shopping bag?"
        description="All reserved items will be removed from your bag and released back to stock."
        confirmLabel="Clear bag"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          void clearCart();
        }}
      />
    </div>
  );
}
