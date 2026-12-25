"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  HeartIcon,
  PlusIcon,
  ShoppingBagIcon,
  StarIcon,
  TagIcon,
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

const CATEGORY_PREVIEW_IMAGE: Record<string, string> = {
  "input-control": "/products/mech-keyboard.jpg",
  "audio-video": "/products/studio-headphones.jpg",
  "power-connectivity": "/products/thunderbolt-dock.jpg",
  "desk-architecture": "/products/desk-lamp.jpg",
};

const PRICE_PRESETS = [
  { label: "Any price", min: "", max: "" },
  { label: "Under $100", min: "", max: "100" },
  { label: "$100 – $200", min: "100", max: "200" },
  { label: "$200+", min: "200", max: "" },
];

function HomePageContent() {
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const user = !session?.error ? (session?.user ?? null) : null;
  const { addToCart, openDrawer } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [deals, setDeals] = useState<Product[]>([]);
  const [allBrands, setAllBrands] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [activeCategory, setActiveCategory] = useState(
    () => searchParams.get("category") || "",
  );
  const [activeBrand, setActiveBrand] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [dealsOnly, setDealsOnly] = useState(
    () => searchParams.get("deals") === "1",
  );
  const [sort, setSort] = useState<SortMode>("newest");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [togglingWishlistId, setTogglingWishlistId] = useState<string | null>(
    null,
  );

  // Sync URL query params when navigating from header search/category bar
  useEffect(() => {
    const qCat = searchParams.get("category") || "";
    const qSearch = searchParams.get("search") || "";
    const qDeals = searchParams.get("deals") === "1";
    setActiveCategory(qCat);
    setSearch(qSearch);
    setDealsOnly(qDeals);
    setPage(1);
  }, [searchParams]);

  // Load categories, featured deals, and brand list once
  useEffect(() => {
    void apiRequest<{ data: Category[] }>("/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => undefined);

    void apiRequest<{ data: Product[] }>("/products?status=PUBLISHED&limit=50")
      .then((res) => {
        const list = res.data || [];
        const onSale = list.filter(
          (p) =>
            p.compareAtPrice && Number(p.compareAtPrice) > Number(p.price),
        );
        setDeals(onSale.slice(0, 4));
        const brands = Array.from(
          new Set(list.map((p) => p.brand).filter((b): b is string => Boolean(b))),
        ).sort();
        setAllBrands(brands);
      })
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
      if (activeBrand) params.set("brand", activeBrand);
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
  }, [
    page,
    search,
    activeCategory,
    activeBrand,
    minPrice,
    maxPrice,
    inStockOnly,
    sort,
    showToast,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => void loadProducts(), 0);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const displayedProducts = useMemo(() => {
    if (!dealsOnly) return products;
    return products.filter(
      (p) => p.compareAtPrice && Number(p.compareAtPrice) > Number(p.price),
    );
  }, [products, dealsOnly]);

  const hasActiveFilters = Boolean(
    search.trim() ||
      activeCategory ||
      activeBrand ||
      minPrice.trim() ||
      maxPrice.trim() ||
      inStockOnly ||
      dealsOnly,
  );

  const clearAllFilters = () => {
    setSearch("");
    setActiveCategory("");
    setActiveBrand("");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setDealsOnly(false);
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

  const selectCategoryAndScroll = (slug: string) => {
    setActiveCategory(slug);
    setDealsOnly(false);
    setPage(1);
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div>
      {/* Promotional E-Commerce Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-8 pb-12 sm:px-6 lg:pt-12 lg:pb-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 rounded-3xl border border-border bg-surface-solid/90 p-6 sm:p-10 shadow-sm">
          <div className="lg:col-span-7 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-accent-soft px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Season Deals · Up to 20% Off Studio Gear
            </div>

            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-text sm:text-5xl lg:text-[3.6rem] leading-[1.05]">
              Upgrade your workspace with{" "}
              <span className="font-editorial text-[1.12em] font-normal text-accent-text">
                precision hardware.
              </span>
            </h1>

            <p className="max-w-lg text-sm sm:text-base text-text-muted leading-relaxed">
              Shop anodized keyboards, studio audio, Thunderbolt docks, and
              ergonomic lighting — backed by live stock and fast dispatch.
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
                Shop all products
              </button>
              <button
                type="button"
                onClick={() => {
                  setDealsOnly(true);
                  setActiveCategory("");
                  setPage(1);
                  document
                    .getElementById("catalog")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`${btnSecondaryCls} px-6 py-3`}
              >
                <TagIcon className="h-4 w-4" />
                View deals
              </button>
            </div>
          </div>

          <div
            className="lg:col-span-5 flex justify-center lg:justify-end animate-fade-up"
            style={{ animationDelay: "80ms" }}
          >
            <div className="relative w-full max-w-[380px] aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-surface-muted shadow-md">
              <Image
                src="/hero-brand.jpg"
                alt="Aura Shop curated workspace essentials"
                fill
                priority
                unoptimized
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-white backdrop-blur-md">
                <div>
                  <div className="text-xs font-semibold">Aura Studio Series</div>
                  <div className="text-[10px] uppercase tracking-[0.12em] text-white/75">
                    Ready to ship · COD Available
                  </div>
                </div>
                <span className="font-mono text-[11px] font-semibold text-emerald-300">
                  {meta?.total ?? 12} items
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category Visual Cards */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-text">
                Shop by Category
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                Jump directly into the gear you need
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => {
              const preview =
                CATEGORY_PREVIEW_IMAGE[cat.slug] || "/products/mech-keyboard.jpg";
              const isSelected = activeCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategoryAndScroll(cat.slug)}
                  className={`group flex items-center gap-3.5 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "border-accent bg-accent-soft/60 shadow-xs"
                      : "border-border bg-surface-solid hover:border-accent hover:shadow-md"
                  }`}
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-muted border border-border">
                    <Image
                      src={preview}
                      alt={cat.name}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-text group-hover:text-accent-text transition-colors truncate">
                      {cat.name}
                    </div>
                    <div className="text-xs text-text-subtle mt-0.5">
                      {cat.productCount ?? 0} products →
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Deals Strip */}
      {deals.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
          <div className="rounded-3xl border border-brand/20 bg-accent-soft/45 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-fg">
                  <TagIcon className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-text">
                    Deals &amp; Best Value
                  </h2>
                  <p className="text-xs text-text-muted">
                    Limited-time savings on studio favorites
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDealsOnly(true);
                  setActiveCategory("");
                  setPage(1);
                  document
                    .getElementById("catalog")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="text-xs font-semibold text-accent-text hover:underline cursor-pointer"
              >
                See all deals →
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {deals.map((item) => {
                const price = Number(item.price);
                const compareAt = Number(item.compareAtPrice || 0);
                const savings = compareAt - price;
                return (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug || item.id}`}
                    className="group flex items-center gap-3 rounded-2xl border border-border bg-surface-solid p-3 hover:border-accent hover:shadow-md transition-all"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-muted border border-border">
                      {item.imageUrl && (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          unoptimized
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="truncate text-xs font-semibold text-text group-hover:text-accent-text transition-colors">
                        {item.name}
                      </div>
                      <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                        <span className="text-sm font-bold text-text">
                          ${price.toFixed(0)}
                        </span>
                        <span className="text-[11px] text-text-subtle line-through">
                          ${compareAt.toFixed(0)}
                        </span>
                      </div>
                      {savings > 0 && (
                        <span className="inline-block rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent-text">
                          Save ${savings.toFixed(0)}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Main E-Commerce Catalog: Left Filter Sidebar + Right Product Grid */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-text">
              {dealsOnly
                ? "Deals & Offers"
                : activeCategory
                  ? categories.find((c) => c.slug === activeCategory)?.name ||
                    "Catalog"
                  : "All Products"}
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Showing{" "}
              <strong className="font-mono text-text">
                {displayedProducts.length}
              </strong>{" "}
              {meta?.total ? `of ${meta.total} ` : ""}items
              {search.trim() ? ` for "${search.trim()}"` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className={`lg:hidden ${btnSecondaryCls} text-xs`}
            >
              {mobileFiltersOpen ? "Hide filters" : "Filters"}
            </button>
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

        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Left Filter Sidebar */}
          <aside
            className={`lg:col-span-3 lg:sticky lg:top-36 rounded-2xl border border-border bg-surface-solid p-5 space-y-6 shadow-2xs ${
              mobileFiltersOpen ? "block" : "hidden lg:block"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-text">
                Filters
              </h3>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-medium text-accent-text hover:underline cursor-pointer"
                >
                  Reset all
                </button>
              )}
            </div>

            {/* Categories */}
            <div className="space-y-2 border-t border-border pt-4">
              <div className="text-xs font-semibold text-text">Category</div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("");
                    setPage(1);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    activeCategory === ""
                      ? "bg-accent text-accent-fg"
                      : "text-text-muted hover:bg-surface-hover hover:text-text"
                  }`}
                >
                  <span>All Categories</span>
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat.slug);
                      setPage(1);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      activeCategory === cat.slug
                        ? "bg-accent text-accent-fg"
                        : "text-text-muted hover:bg-surface-hover hover:text-text"
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    <span className="font-mono text-[10px] opacity-80">
                      {cat.productCount ?? 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="space-y-2.5 border-t border-border pt-4">
              <div className="text-xs font-semibold text-text">Price</div>
              <div className="space-y-1">
                {PRICE_PRESETS.map((preset) => {
                  const active =
                    minPrice === preset.min && maxPrice === preset.max;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setMinPrice(preset.min);
                        setMaxPrice(preset.max);
                        setPage(1);
                      }}
                      className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-accent-soft text-accent-text"
                          : "text-text-muted hover:bg-surface-hover hover:text-text"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Min $"
                  className={`${inputCls} text-xs font-mono py-1`}
                />
                <span className="text-text-subtle text-xs">–</span>
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Max $"
                  className={`${inputCls} text-xs font-mono py-1`}
                />
              </div>
            </div>

            {/* Brands */}
            {allBrands.length > 0 && (
              <div className="space-y-2 border-t border-border pt-4">
                <div className="text-xs font-semibold text-text">Brand</div>
                <div className="space-y-1">
                  {allBrands.map((brand) => {
                    const checked = activeBrand === brand;
                    return (
                      <label
                        key={brand}
                        className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs text-text-muted hover:bg-surface-hover hover:text-text cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setActiveBrand(checked ? "" : brand);
                            setPage(1);
                          }}
                          className="accent-accent h-3.5 w-3.5 rounded cursor-pointer"
                        />
                        <span className="truncate">{brand}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Availability & Deals */}
            <div className="space-y-2 border-t border-border pt-4">
              <div className="text-xs font-semibold text-text">
                Availability
              </div>
              <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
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
              <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={dealsOnly}
                  onChange={(e) => {
                    setDealsOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-accent h-3.5 w-3.5 rounded cursor-pointer"
                />
                On sale / Deals only
              </label>
            </div>
          </aside>

          {/* Right Product Grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <HomeCatalogSkeleton count={6} />
            ) : displayedProducts.length === 0 ? (
              <EmptyState
                icon={<ShoppingBagIcon className="h-5 w-5" />}
                title="No products found"
                description={
                  hasActiveFilters
                    ? "Try clearing some filters to see more products."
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
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {displayedProducts.map((product, idx) => {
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
                                product.images?.[1]
                                  ? "group-hover:opacity-0"
                                  : ""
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

                        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                          {discountPct && (
                            <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 font-mono text-[10px] font-semibold text-accent-fg shadow-xs">
                              −{discountPct}%
                            </span>
                          )}
                          {product.stock !== undefined &&
                            product.stock <= 0 && (
                              <span className="inline-flex items-center rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                                Sold out
                              </span>
                            )}
                        </div>

                        <button
                          type="button"
                          disabled={togglingWishlistId === product.id}
                          onClick={(e) => void handleWishlist(e, product)}
                          aria-label={
                            saved ? "Remove from wishlist" : "Save to wishlist"
                          }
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
                            {product.category?.name ||
                              product.brand ||
                              product.sku}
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
              <div className="mt-12 flex items-center justify-center gap-2">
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
                  onClick={() =>
                    setPage((p) => Math.min(meta.totalPages, p + 1))
                  }
                  className={btnSecondaryCls}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeCatalogSkeleton count={6} />}>
      <HomePageContent />
    </Suspense>
  );
}
