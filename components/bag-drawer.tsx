"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBagIcon, TrashIcon, XIcon } from "@/components/icons";
import { btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Product } from "@/lib/types";

export function BagDrawer() {
  const {
    items,
    itemCount,
    drawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { showToast } = useToast();

  const [productMap, setProductMap] = useState<Record<string, Product>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.paddingRight = prevBodyPaddingRight;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen, closeDrawer]);

  useEffect(() => {
    if (!drawerOpen || items.length === 0) return;

    let active = true;
    const loadMissing = async () => {
      const missing = items.filter((item) => !productMap[item.productId]);
      if (missing.length === 0) return;

      const results = await Promise.allSettled(
        missing.map((item) =>
          apiRequest<Product>(`/products/${item.productId}`),
        ),
      );
      if (!active) return;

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

    const timer = setTimeout(() => void loadMissing(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [drawerOpen, items, productMap]);

  if (!drawerOpen) return null;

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

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={closeDrawer}
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-surface-solid shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-text">
              Shopping Bag ({itemCount})
            </h2>
            <p className="text-xs text-text-subtle">
              Items are reserved while you shop
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close bag"
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-hover hover:text-text transition-colors cursor-pointer"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-surface-muted text-text-subtle">
                <ShoppingBagIcon className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-text mb-1">
                Your bag is empty
              </p>
              <p className="text-xs text-text-muted mb-5">
                Explore the catalog to add items to your bag.
              </p>
              <button
                type="button"
                onClick={closeDrawer}
                className={btnPrimaryCls}
              >
                Continue shopping
              </button>
            </div>
          ) : (
            items.map((item) => {
              const product = productMap[item.productId];
              const price = product ? Number(product.price) : 0;

              return (
                <div
                  key={item.productId}
                  className="rounded-xl border border-border bg-bg/50 p-3.5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {product?.imageUrl && (
                        <Link
                          href={`/products/${item.productId}`}
                          onClick={closeDrawer}
                          className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted"
                        >
                          <Image
                            src={product.imageUrl}
                            alt={product.name}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </Link>
                      )}
                      <div className="min-w-0">
                        <Link
                          href={`/products/${item.productId}`}
                          onClick={closeDrawer}
                          className="block truncate text-sm font-medium text-text hover:text-accent-text"
                        >
                          {product?.name || "Loading..."}
                        </Link>
                        <div className="font-mono text-xs text-text-subtle">
                          ${price.toFixed(2)} each
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === item.productId}
                      onClick={() => void handleQty(item.productId, 0)}
                      aria-label="Remove item"
                      className="rounded-md p-1 text-text-subtle hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-border bg-surface">
                      <button
                        type="button"
                        disabled={busyId === item.productId}
                        onClick={() =>
                          void handleQty(item.productId, item.quantity - 1)
                        }
                        className="px-2.5 py-1 text-xs font-medium text-text-muted hover:text-text cursor-pointer"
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
                        className="px-2.5 py-1 text-xs font-medium text-text-muted hover:text-text cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-mono text-sm font-semibold text-text tabular-nums">
                      ${(price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-border bg-surface p-5 space-y-3.5">
            {/* Free Shipping Progress Bar */}
            <div className="rounded-xl border border-border bg-bg/60 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                {subtotal >= 100 ? (
                  <span className="font-semibold text-accent-text">
                    ✓ You unlocked FREE Express Shipping!
                  </span>
                ) : (
                  <span className="text-text-muted">
                    Add{" "}
                    <strong className="font-mono text-text">
                      ${(100 - subtotal).toFixed(2)}
                    </strong>{" "}
                    more for <strong className="text-accent-text">FREE shipping</strong>
                  </span>
                )}
                <span className="font-mono text-[11px] text-text-subtle">
                  {Math.min(100, Math.round((subtotal / 100) * 100))}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${Math.min(100, (subtotal / 100) * 100)}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-text-muted">Subtotal</span>
              <span className="font-mono text-base font-semibold text-text tabular-nums">
                ${subtotal.toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className={`${btnSecondaryCls} py-2.5`}
              >
                View bag
              </Link>
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className={`${btnPrimaryCls} py-2.5`}
              >
                Checkout
              </Link>
            </div>

            <button
              type="button"
              onClick={() => void clearCart()}
              className="w-full text-center text-xs text-text-subtle hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
            >
              Clear bag
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
