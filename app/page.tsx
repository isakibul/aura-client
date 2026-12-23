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
        limit: "12",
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

  const handleQuickAdd = async (
    e: React.MouseEvent,
    product: Product,
  ) => {
    e.preventDefault();
    e.stopPropagation();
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
      {/* Editorial Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:pt-20 lg:pb-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-7 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-accent-soft px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-accent-text">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Curated Collection · 01
            </div>

            <h1 className="text-4xl font-semibold tracking-[-0.03em] text-text sm:text-6xl lg:text-[4.25rem] leading-[1.03]">
              Thoughtfully crafted desk{" "}
              <span className="font-editorial text-[1.12em] font-normal text-accent-text">
                essentials.
              </span>
            </h1>

            <p className="max-w-lg text-base text-text-muted leading-relaxed">
              Anodized aluminum hardware, studio audio, and tactile everyday
              objects designed for calm, focused workspaces.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("catalog")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className={`${btnPrimaryCls} px-7 py-3`}
              >
                Explore collection
              </button>
              <Link href="/cart" className={`${btnSecondaryCls} px-6 py-3`}>
                View bag
              </Link>
            </div>
          </div>

          <div
            className="lg:col-span-5 flex justify-center lg:justify-end animate-fade-up"
            style={{ animationDelay: "90ms" }}
          >
            <div className="glass-card relative w-full max-w-[390px] rounded-[2rem] p-2.5 shadow-xl">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.5rem] bg-surface-muted">
                <Image
                  src="/hero-brand.jpg"
                  alt="Aura Shop curated workspace essentials"
                  fill
                  priority
                  unoptimized
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between rounded-2xl border border-white/15 bg-black/45 px-4 py-2.5 text-white backdrop-blur-md">
                  <div>
                    <div className="text-xs font-medium tracking-tight">
                      Aura Studio Series
                    </div>
                    <div className="text-[10px] uppercase tracking-[0.14em] text-white/70">
                      Studio Craft Edition
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-emerald-300/95">
                    {meta?.total ?? 12} pieces
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hairline Perks Strip */}
      <div className="border-y border-border bg-surface/55 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted sm:px-6">
          <span>Complimentary Express Shipping</span>
          <span className="hidden sm:inline text-border-strong">·</span>
          <span>Live Stock Reservation</span>
          <span className="hidden sm:inline text-border-strong">·</span>
          <span>30-Day Returns</span>
          <span className="hidden sm:inline text-border-strong">·</span>
          <span>Cash on Delivery</span>
        </div>
      </div>

      {/* Gallery Catalog */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-accent-text mb-2">
              The Collection
            </p>
            <h2 className="text-3xl font-semibold tracking-[-0.025em] text-text sm:text-4xl">
              Selected{" "}
              <span className="font-editorial font-normal text-[1.1em]">
                objects
              </span>
            </h2>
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
                <SearchIcon className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 h-4 w-4 text-text-subtle" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search objects or SKU..."
                  className={`${inputCls} pl-7`}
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
          <HomeCatalogSkeleton count={8} />
        ) : sortedProducts.length === 0 ? (
          <EmptyState
            icon={<ShoppingBagIcon className="h-5 w-5" />}
            title="No objects found"
            description={
              search
                ? "Try clearing your search filter to see the full collection."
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
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {sortedProducts.map((product, idx) => (
              <article
                key={product.id}
                className="group flex flex-col animate-fade-up"
                style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
              >
                <Link
                  href={`/products/${product.id}`}
                  className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl border border-border bg-surface-muted transition-all duration-500 group-hover:border-border-strong group-hover:shadow-xl"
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

                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                  <button
                    type="button"
                    disabled={addingId === product.id || !product.inventoryId}
                    onClick={(e) => void handleQuickAdd(e, product)}
                    className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-1.5 rounded-full border border-white/25 bg-black/65 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition-all duration-300 hover:bg-accent hover:text-accent-fg hover:border-accent active:scale-[0.98] disabled:opacity-40 cursor-pointer sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
                  >
                    <PlusIcon className="h-3.5 w-3.5" />
                    {addingId === product.id ? "Adding..." : "Quick add"}
                  </button>
                </Link>

                <div className="mt-4 space-y-1 px-0.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <Link
                      href={`/products/${product.id}`}
                      className="text-sm font-medium tracking-tight text-text group-hover:text-accent-text transition-colors truncate"
                    >
                      {product.name}
                    </Link>
                    <span className="font-mono text-sm font-medium text-text tabular-nums shrink-0">
                      ${Number(product.price).toFixed(0)}
                    </span>
                  </div>
                  <p className="text-xs text-text-subtle line-clamp-1">
                    {product.description || product.sku}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="mt-14 flex items-center justify-center gap-3 text-xs text-text-muted">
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

      {/* Editorial Philosophy Band */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="glass-card rounded-3xl px-6 py-12 text-center sm:px-12 sm:py-16">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-accent-text mb-3">
            Our Philosophy
          </p>
          <blockquote className="mx-auto max-w-2xl text-2xl font-medium tracking-[-0.02em] text-text sm:text-3xl leading-snug">
            Fewer things,{" "}
            <span className="font-editorial font-normal text-[1.12em]">
              better made.
            </span>{" "}
            Every object in the Aura collection is machined to age gracefully on
            your desk.
          </blockquote>
        </div>
      </section>
    </div>
  );
}
