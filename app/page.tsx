"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PlusIcon, SearchIcon, ShoppingBagIcon } from "@/components/icons";
import { HomeCatalogSkeleton } from "@/components/page-skeletons";
import {
  EmptyState,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from "@/components/ui";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { PaginationMeta, Product } from "@/lib/types";

type SortMode = "newest" | "price_asc" | "price_desc";

export default function HomePage() {
  const { addToCart, openDrawer } = useCart();
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("newest");
  const [page, setPage] = useState(1);
  const [addingId, setAddingId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "9",
        status: "PUBLISHED",
      });
      if (search.trim()) {
        params.set("search", search.trim());
      }

      const res = await apiRequest<{ data: Product[]; meta?: PaginationMeta }>(
        `/products?${params.toString()}`,
      );
      setProducts(res.data || []);
      setMeta(res.meta || null);
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to load products",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => void loadProducts(), 0);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const sortedProducts = useMemo(() => {
    const copy = [...products];
    if (sort === "price_asc") {
      copy.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "price_desc") {
      copy.sort((a, b) => Number(b.price) - Number(a.price));
    }
    return copy;
  }, [products, sort]);

  const handleQuickAdd = async (product: Product) => {
    if (!product.inventoryId) {
      showToast("Inventory is not linked for this product", "error");
      return;
    }

    setAddingId(product.id);
    try {
      await addToCart(product.id, product.inventoryId, 1);
      showToast(`${product.name} added to your bag`, "success");
      openDrawer();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to add to bag",
        "error",
      );
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-border bg-surface/65 backdrop-blur-xs">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              New Season Collection
            </span>

            <h1 className="text-4xl font-semibold tracking-tight text-text sm:text-5xl lg:text-6xl leading-[1.08]">
              Thoughtfully crafted tech &amp; desk essentials.
            </h1>

            <p className="max-w-xl text-base text-text-muted leading-relaxed">
              Explore modern workspace hardware, studio audio, and everyday carry
              built for clarity and longevity. Real-time stock and fast tracked
              delivery on every order.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("catalog")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className={`${btnPrimaryCls} px-5 py-2.5`}
              >
                Shop collection
              </button>
              <Link href="/cart" className={`${btnSecondaryCls} px-5 py-2.5`}>
                View bag
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative aspect-[4/5] w-full max-w-[360px] overflow-hidden rounded-2xl border border-border bg-surface-muted shadow-lg">
              <Image
                src="/hero-brand.jpg"
                alt="Aura Shop curated workspace essentials"
                fill
                priority
                unoptimized
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Perks Strip */}
      <div className="border-b border-border bg-surface/40 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 text-xs font-medium text-text-muted sm:px-6">
          <span>Free express shipping</span>
          <span>Live inventory reservation</span>
          <span>30-day hassle-free returns</span>
          <span>Cash on delivery available</span>
        </div>
      </div>

      {/* Catalog */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-text">
              Featured Products
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Browse available items ready for immediate dispatch.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                void loadProducts();
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1 sm:w-64">
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-subtle" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products or SKU..."
                  className={`${inputCls} pl-9`}
                />
              </div>
              <button type="submit" className={btnSecondaryCls}>
                Search
              </button>
            </form>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              className={selectCls}
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {loading ? (
          <HomeCatalogSkeleton count={6} />
        ) : sortedProducts.length === 0 ? (
          <EmptyState
            icon={<ShoppingBagIcon className="h-5 w-5" />}
            title="No products found"
            description={
              search
                ? "Try clearing your search filter to see all published items."
                : "No published products are available right now."
            }
            action={
              search ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  className={btnSecondaryCls}
                >
                  Clear search
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sortedProducts.map((product) => (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs transition-all hover:border-border-strong hover:shadow-md"
              >
                <Link
                  href={`/products/${product.id}`}
                  className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-muted"
                >
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono text-xs text-text-subtle">
                      {product.sku}
                    </div>
                  )}
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <div className="font-mono text-[11px] text-text-subtle mb-1">
                    {product.sku}
                  </div>
                  <Link
                    href={`/products/${product.id}`}
                    className="text-base font-semibold text-text group-hover:text-accent-text transition-colors line-clamp-1"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-1.5 text-sm text-text-muted line-clamp-2 flex-1">
                    {product.description ||
                      "Precision-crafted essential ready to ship."}
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-3 pt-4 border-t border-border">
                    <span className="font-mono text-base font-semibold text-text tabular-nums">
                      ${Number(product.price).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      disabled={addingId === product.id || !product.inventoryId}
                      onClick={() => void handleQuickAdd(product)}
                      className={`${btnPrimaryCls} py-1.5 px-3 text-xs`}
                    >
                      <PlusIcon className="h-3.5 w-3.5" />
                      {addingId === product.id ? "Adding..." : "Add to bag"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3 text-xs text-text-muted">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={btnSecondaryCls}
            >
              Previous
            </button>
            <span>
              Page <strong className="text-text">{meta.page}</strong> of{" "}
              <strong className="text-text">{meta.totalPages}</strong>
            </span>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className={btnSecondaryCls}
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
