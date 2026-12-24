"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import {
  AuraLogo,
  ChevronDownIcon,
  HeartIcon,
  LogOutIcon,
  PackageIcon,
  ShoppingBagIcon,
  UserIcon,
} from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

export function Navbar() {
  const { data: session, status } = useSession();
  const user = !session?.error ? (session?.user ?? null) : null;
  const { itemCount, openDrawer } = useCart();
  const { items: wishlistItems } = useWishlist();

  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-40 border-b border-border bg-surface backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <AuraLogo className="h-8 w-8 transition-transform duration-300 group-hover:scale-105" />
            <span className="text-base font-semibold tracking-tight text-text">
              Aura Shop
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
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
                <span className="hidden sm:inline max-w-[100px] truncate text-xs">
                  {user.name}
                </span>
                <ChevronDownIcon
                  className={`h-3.5 w-3.5 text-text-subtle transition-transform ${menuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 origin-top-right rounded-xl border border-border bg-surface-solid p-1.5 shadow-xl"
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
              className="inline-flex h-9 items-center justify-center rounded-full bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent-hover active:scale-[0.98] transition-all"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
