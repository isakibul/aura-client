import { create } from "zustand";
import { apiRequest } from "@/lib/api";
import type { WishlistRecord } from "@/lib/types";

type WishlistState = {
  items: WishlistRecord[];
  loading: boolean;
  isWishlisted: (productId: string) => boolean;
  refreshWishlist: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<boolean>;
  clearWishlist: () => void;
};

export const useWishlistStore = create<WishlistState>((set, get) => ({
  items: [],
  loading: false,

  isWishlisted: (productId: string) =>
    get().items.some((item) => item.productId === productId),

  refreshWishlist: async () => {
    set({ loading: true });
    try {
      const res = await apiRequest<{ data: WishlistRecord[] }>("/wishlist", {
        auth: true,
      });
      set({ items: res.data || [] });
    } catch {
      // Ignore silent load errors
    } finally {
      set({ loading: false });
    }
  },

  toggleWishlist: async (productId: string) => {
    const res = await apiRequest<{ wishlisted: boolean }>(
      `/wishlist/${productId}`,
      { method: "POST", auth: true },
    );
    await get().refreshWishlist();
    return res.wishlisted;
  },

  clearWishlist: () => set({ items: [], loading: false }),
}));
