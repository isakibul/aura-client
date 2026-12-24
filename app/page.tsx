"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import {
  HeartIcon,
  PlusIcon,
  SearchIcon,
  ShoppingBagIcon,
  StarIcon,
} from "@/components/icons";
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
import { useWishlist } from "@/context/wishlist-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Category, PaginationMeta, Product } from "@/lib/types";

type SortMode = "newest" | "price_asc" | "price_desc" | "rating";

export default function HomePage() {
  const { data: session } = useSession();
  const user = !session?.error ? (session?.user ?? null) : null;
  const { addToCart, openDrawer } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<SortMode>("newest");
  const [page, setPage] = useState(1);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [togglingWishlistId, setTogglingWishlistId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    void apiRequest<{ data: Category[] }>("/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => undefined);
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
        status: "PUBLISHED",
        sort,
      });
      if (search.trim()) params.set("search", search.trim());
      if (activeCategory) params.set("category", activeCategory);
      if (minPrice.trim()) params.set("minPrice", minPrice.trim());
      if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
      if (inStockOnly) params.set("inStock", "true");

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
  }, [page, search, activeCategory, minPrice, maxPrice, inStockOnly, sort, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => void loadProducts(), 0);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const hasActiveFilters = Boolean(
    search.trim() || activeCategory || minPrice.trim() || maxPrice.trim() || inStockOnly,
  );

  const clearAllFilters = () => {
    setSearch("");
    setActiveCategory("");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setSort("newest");
    setPage(1);
  };

  const handleQuickAdd = async (e: React.MouseEvent, product: Product) => {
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

  const handleWishlist = async (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast("Sign in to save items to your wishlist", "info");
      return;
    }
    setTogglingWishlistId(product.id);
    try {
      const added = await toggleWishlist(product.id);
      showToast(
        added
          ? `Saved ${product.name} to wishlist`
          : `Removed ${product.name} from wishlist`,
        "success",
      );
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Could not update wishlist",
        "error",
      );
    } finally {
      setTogglingWishlistId(null);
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
          <span>Free Shipping Over $100</span>
          <span className="hidden sm:inline text-border-strong">·</span>
          <span>Live Stock Reservation</span>
          <span className="hidden sm:inline text-border-strong">·</span>
          <span>30-Day Returns</span>
          <span className="hidden sm:inline text-border-strong">·</span>
          <span>Promo Code WELCOME10</span>
        </div>
      </div>

      {/* Gallery Catalog */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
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
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search objects, brand, or SKU..."
                  className={`${inputCls} pl-7`}
                />
              </div>
              <button type="submit" className={btnSecondaryCls}>
                Search
              </button>
            </form>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as SortMode);
                setPage(1);
              }}
              className={selectCls}
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Sort: Top Rated</option>
            </select>
          </div>
        </div>

        {/* Category Pills + Price & Stock Filters */}
        <div className="mb-10 flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveCategory("");
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeCategory === ""
                  ? "bg-accent text-accent-fg shadow-xs"
                  : "border border-border bg-surface text-text-muted hover:bg-accent hover:text-accent-fg hover:border-accent"
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.slug);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  activeCategory === cat.slug
                    ? "bg-accent text-accent-fg shadow-xs"
                    : "border border-border bg-surface text-text-muted hover:bg-accent hover:text-accent-fg hover:border-accent"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-text-subtle">Price</span>
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Min"
                className={`${inputCls} w-18 py-1 text-xs font-mono`}
              />
              <span className="text-text-subtle">–</span>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Max"
                className={`${inputCls} w-18 py-1 text-xs font-mono`}
              />
            </div>

            <label className="inline-flex items-center gap-1.5 text-text-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-accent h-3.5 w-3.5 rounded cursor-pointer"
              />
              In stock only
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-medium text-accent-text hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <HomeCatalogSkeleton count={8} />
        ) : products.length === 0 ? (
          <EmptyState
            icon={<ShoppingBagIcon className="h-5 w-5" />}
            title="No objects found"
            description={
              hasActiveFilters
                ? "Try clearing your filters to see the full collection."
                : "No published products are available right now."
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className={btnSecondaryCls}
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, idx) => {
              const price = Number(product.price);
              const compareAt = product.compareAtPrice
                ? Number(product.compareAtPrice)
                : null;
              const discountPct =
                compareAt && compareAt > price
                  ? Math.round(((compareAt - price) / compareAt) * 100)
                  : null;
              const saved = isWishlisted(product.id);
              const href = `/products/${product.slug || product.id}`;

              return (
                <article
                  key={product.id}
                  className="group flex flex-col animate-fade-up"
                  style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                >
                  <Link
                    href={href}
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

                    {/* Top badges */}
                    <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                      {discountPct && (
                        <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 font-mono text-[10px] font-semibold text-accent-fg shadow-xs">
                          −{discountPct}%
                        </span>
                      )}
                      {product.stock !== undefined && product.stock <= 0 && (
                        <span className="inline-flex items-center rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                          Sold out
                        </span>
                      )}
                    </div>

                    {/* Wishlist toggle */}
                    <button
                      type="button"
                      disabled={togglingWishlistId === product.id}
                      onClick={(e) => void handleWishlist(e, product)}
                      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                      className={`absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all cursor-pointer ${
                        saved
                          ? "border-accent bg-accent text-accent-fg"
                          : "border-white/25 bg-black/45 text-white hover:bg-accent hover:text-accent-fg hover:border-accent"
                      }`}
                    >
                      <HeartIcon className="h-3.5 w-3.5" filled={saved} />
                    </button>

                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                    <button
                      type="button"
                      disabled={
                        addingId === product.id ||
                        !product.inventoryId ||
                        (product.stock !== undefined && product.stock <= 0)
                      }
                      onClick={(e) => void handleQuickAdd(e, product)}
                      className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-1.5 rounded-full border border-white/25 bg-black/65 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition-all duration-300 hover:bg-accent hover:text-accent-fg hover:border-accent active:scale-[0.98] disabled:opacity-40 cursor-pointer sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
                    >
                      <PlusIcon className="h-3.5 w-3.5" />
                      {addingId === product.id ? "Adding..." : "Quick add"}
                    </button>
                  </Link>

                  <div className="mt-4 space-y-1 px-0.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-text-subtle">
                      <span className="truncate">
                        {product.category?.name || product.brand || product.sku}
                      </span>
                      {(product.reviewCount ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-mono text-accent-text shrink-0">
                          <StarIcon className="h-3 w-3" filled />
                          {Number(product.averageRating ?? 0).toFixed(1)}
                          <span className="text-text-subtle">
                            ({product.reviewCount})
                          </span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <Link
                        href={href}
                        className="text-sm font-medium tracking-tight text-text group-hover:text-accent-text transition-colors truncate"
                      >
                        {product.name}
                      </Link>
                      <div className="flex items-baseline gap-1.5 shrink-0 font-mono tabular-nums">
                        {compareAt && compareAt > price && (
                          <span className="text-xs text-text-subtle line-through">
                            ${compareAt.toFixed(0)}
                          </span>
                        )}
                        <span className="text-sm font-medium text-text">
                          ${price.toFixed(0)}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-text-subtle line-clamp-1">
                      {product.description || product.sku}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="mt-14 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={btnSecondaryCls}
            >
              Previous
            </button>
            <span className="px-3 font-mono text-xs text-text-muted tabular-nums">
              {meta.page} / {meta.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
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
