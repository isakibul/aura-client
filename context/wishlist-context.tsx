"use client";

import { useSession } from "next-auth/react";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiRequest } from "@/lib/api";
import type { WishlistRecord } from "@/lib/types";

type WishlistContextValue = {
  items: WishlistRecord[];
  loading: boolean;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<boolean>;
  refreshWishlist: () => Promise<void>;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const user = !session?.error ? (session?.user ?? null) : null;
  const [items, setItems] = useState<WishlistRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ data: WishlistRecord[] }>("/wishlist", {
        auth: true,
      });
      setItems(res.data || []);
    } catch {
      // Ignore silent load errors
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (status === "loading") return;
    void refreshWishlist();
  }, [status, refreshWishlist]);

  const wishlistIdSet = useMemo(
    () => new Set(items.map((i) => i.productId)),
    [items],
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIdSet.has(productId),
    [wishlistIdSet],
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const res = await apiRequest<{ wishlisted: boolean }>(
        `/wishlist/${productId}`,
        { method: "POST", auth: true },
      );
      await refreshWishlist();
      return res.wishlisted;
    },
    [refreshWishlist],
  );

  return (
    <WishlistContext.Provider
      value={{ items, loading, isWishlisted, toggleWishlist, refreshWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
