"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  VelocityLogo,
  ChevronDownIcon,
  HeartIcon,
  LogOutIcon,
  PackageIcon,
  SearchIcon,
  ShoppingBagIcon,
  UserIcon,
  XIcon,
} from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { useCartStore } from "@/store/cart-store";
import { useWishlistStore } from "@/store/wishlist-store";
import { apiRequest } from "@/lib/api";
import type { Category, Product } from "@/lib/types";

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

export function Navbar() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const user = !session?.error ? (session?.user ?? null) : null;
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistItems = useWishlistStore((s) => s.items);

  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Categories for nav strip
  const [categories, setCategories] = useState<Category[]>([]);

  // Live search state
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void apiRequest<{ data: Category[] }>("/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    let active = true;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest<{ data: Product[] }>(
          `/products?status=PUBLISHED&limit=5&search=${encodeURIComponent(trimmed)}`,
        );
        if (active) setResults(res.data || []);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    if (trimmed) {
      router.push(`/?search=${encodeURIComponent(trimmed)}#catalog`);
    } else {
      router.push("/#catalog");
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 shadow-2xs">
      {/* Top Promo Announcement Bar */}
      <div className="h-8 bg-accent text-accent-fg">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-center px-4 text-[11px] font-medium tracking-wide truncate">
          <span>
            Free Express Shipping on orders over $100 · Use code{" "}
            <strong className="font-mono underline underline-offset-2">
              WELCOME10
            </strong>{" "}
            for 10% off
          </span>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="relative z-20 border-b border-border bg-surface-solid/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <VelocityLogo className="h-8 w-8 transition-transform duration-300 group-hover:scale-105" />
            <span className="hidden sm:inline text-base font-semibold tracking-tight text-text">
              Velocity
            </span>
          </Link>

          {/* Centered Live Search Bar */}
          <div ref={searchRef} className="relative flex-1 max-w-xl">
            <form onSubmit={handleSearchSubmit} className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-subtle" />
              <input
                type="text"
                value={query}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search keyboards, audio, docks, lamps..."
                className="w-full rounded-full border border-border-strong bg-surface-muted/65 pl-9 pr-9 py-2 text-sm text-text placeholder:text-text-subtle focus:border-brand focus:bg-surface-solid focus:outline-none transition-colors"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery("");
                    setResults([]);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-text-subtle hover:bg-surface-hover hover:text-text cursor-pointer"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </form>

            {/* Instant Search Results Dropdown */}
            {searchOpen && query.trim().length >= 2 && (
              <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-surface-solid shadow-2xl">
                {searching ? (
                  <div className="px-4 py-4 text-xs text-text-muted">
                    Searching catalog...
                  </div>
                ) : results.length === 0 ? (
                  <div className="px-4 py-4 text-xs text-text-muted">
                    No products matching &ldquo;{query.trim()}&rdquo;
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {results.map((item) => (
                      <Link
                        key={item.id}
                        href={`/products/${item.slug || item.id}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-surface-hover transition-colors"
                      >
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
                          {item.imageUrl && (
                            <Image
                              src={item.imageUrl}
                              alt={item.name}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-text">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-text-subtle truncate">
                            {item.category?.name || item.brand || item.sku}
                          </div>
                        </div>
                        <div className="font-mono text-xs font-semibold text-accent-text tabular-nums shrink-0">
                          ${Number(item.price).toFixed(0)}
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={(e) => handleSearchSubmit(e as unknown as FormEvent)}
                      className="w-full bg-surface-muted/50 px-4 py-2 text-center text-xs font-medium text-accent-text hover:bg-accent hover:text-accent-fg transition-colors cursor-pointer"
                    >
                      View all results for &ldquo;{query.trim()}&rdquo; →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            {user && (
              <Link
                href="/wishlist"
                aria-label="Saved items"
                title="Saved items"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-accent hover:text-accent-fg hover:border-accent transition-colors"
              >
                <HeartIcon className="h-4 w-4" />
                {wishlistItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-fg shadow-xs">
                    {wishlistItems.length}
                  </span>
                )}
              </Link>
            )}

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open shopping bag"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-accent hover:text-accent-fg hover:border-accent transition-colors cursor-pointer"
            >
              <ShoppingBagIcon className="h-4 w-4" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-fg shadow-xs">
                  {itemCount}
                </span>
              )}
            </button>

            {status === "loading" ? (
              <div
                aria-hidden="true"
                className="h-9 w-24 animate-pulse rounded-lg border border-border bg-surface-muted"
              />
            ) : user ? (
              <div ref={dropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface pl-1.5 pr-2.5 text-sm font-medium text-text hover:bg-surface-hover transition-colors cursor-pointer"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-[11px] font-semibold text-accent-fg">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden md:inline max-w-[100px] truncate text-xs">
                    {user.name}
                  </span>
                  <ChevronDownIcon
                    className={`h-3.5 w-3.5 text-text-subtle transition-transform ${menuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-60 origin-top-right rounded-xl border border-border bg-surface-solid p-1.5 shadow-xl"
                  >
                    <div className="rounded-lg bg-surface-muted/70 px-3 py-2.5 mb-1">
                      <div className="truncate text-sm font-semibold text-text">
                        {user.name}
                      </div>
                      <div className="truncate text-xs text-text-subtle">
                        {user.email}
                      </div>
                    </div>

                    <Link
                      href="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-muted hover:bg-surface-hover hover:text-text transition-colors"
                    >
                      <UserIcon className="h-4 w-4" />
                      Account Settings
                    </Link>
                    <Link
                      href="/orders"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-muted hover:bg-surface-hover hover:text-text transition-colors"
                    >
                      <PackageIcon className="h-4 w-4" />
                      My Orders
                    </Link>
                    <Link
                      href="/wishlist"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-muted hover:bg-surface-hover hover:text-text transition-colors"
                    >
                      <HeartIcon className="h-4 w-4" />
                      Saved Items
                    </Link>

                    <div className="my-1 border-t border-border" />

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut({ redirect: false });
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <LogOutIcon className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 items-center justify-center rounded-full bg-accent px-4 text-sm font-medium capitalize text-accent-fg hover:bg-accent-hover active:scale-[0.98] transition-all"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Category Navigation Strip */}
      <nav
        aria-label="Shop categories"
        className="relative z-10 h-10 border-b border-border bg-surface/90 backdrop-blur-md"
      >
        <div className="mx-auto flex h-full max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6 text-xs font-medium">
          <Link
            href="/#catalog"
            className="shrink-0 rounded-md px-2.5 py-1 text-text-muted hover:bg-accent hover:text-accent-fg transition-colors"
          >
            All Products
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/?category=${encodeURIComponent(cat.slug)}#catalog`}
              className="shrink-0 rounded-md px-2.5 py-1 text-text-muted hover:bg-accent hover:text-accent-fg transition-colors"
            >
              {cat.name}
            </Link>
          ))}
          <Link
            href="/?deals=1#catalog"
            className="shrink-0 rounded-md px-2.5 py-1 text-accent-text font-semibold hover:bg-accent hover:text-accent-fg transition-colors"
          >
            Deals &amp; Offers
          </Link>
        </div>
      </nav>
    </header>
  );
}
