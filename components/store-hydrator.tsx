"use client";

import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { Toaster } from "sonner";
import { useCartStore } from "@/store/cart-store";
import { useThemeStore } from "@/store/theme-store";
import { useWishlistStore } from "@/store/wishlist-store";

export function StoreHydrator() {
  const { data: session, status } = useSession();
  const user = !session?.error ? (session?.user ?? null) : null;

  const theme = useThemeStore((s) => s.theme);
  const initTheme = useThemeStore((s) => s.initTheme);
  const refreshCart = useCartStore((s) => s.refreshCart);
  const refreshWishlist = useWishlistStore((s) => s.refreshWishlist);
  const clearWishlist = useWishlistStore((s) => s.clearWishlist);

  useEffect(() => {
    initTheme();
    void refreshCart();
  }, [initTheme, refreshCart]);

  useEffect(() => {
    if (status === "loading") return;
    if (user) {
      void refreshWishlist();
    } else {
      clearWishlist();
    }
  }, [status, user, refreshWishlist, clearWishlist]);

  return (
    <Toaster
      position="top-center"
      closeButton
      theme={theme}
      toastOptions={{
        duration: 3500,
        style: {
          fontFamily: "var(--font-space-grotesk), system-ui, sans-serif",
        },
        classNames: {
          toast:
            "!rounded-xl !border !border-border-strong !bg-surface-solid !text-text !shadow-xl",
          success: "!bg-accent !text-accent-fg !border-accent",
          info: "!bg-surface-solid !text-accent-text !border-brand/40",
          error: "!bg-rose-950 !text-rose-50 !border-rose-800",
          closeButton: "!bg-surface-solid !text-text !border-border",
        },
      }}
    />
  );
}
