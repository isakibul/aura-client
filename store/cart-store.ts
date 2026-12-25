import { create } from "zustand";
import { apiRequest, tokenStorage } from "@/lib/api";
import type { CartItem } from "@/lib/types";

type CartState = {
  items: CartItem[];
  itemCount: number;
  loading: boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  isInCart: (productId: string) => boolean;
  refreshCart: () => Promise<void>;
  addToCart: (
    productId: string,
    inventoryId: string,
    quantity: number,
  ) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  resetLocalSession: () => void;
};

const countItems = (items: CartItem[]) =>
  items.reduce((sum, item) => sum + item.quantity, 0);

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  itemCount: 0,
  loading: false,
  drawerOpen: false,

  openDrawer: () => set({ drawerOpen: true }),
  closeDrawer: () => set({ drawerOpen: false }),

  isInCart: (productId: string) =>
    get().items.some((item) => item.productId === productId),

  refreshCart: async () => {
    if (!tokenStorage.getCartSessionId()) {
      set({ items: [], itemCount: 0 });
      return;
    }

    set({ loading: true });
    try {
      const res = await apiRequest<{ data: CartItem[] }>("/cart/me");
      const next = res.data || [];
      set({ items: next, itemCount: countItems(next) });
    } catch {
      set({ items: [], itemCount: 0 });
    } finally {
      set({ loading: false });
    }
  },

  addToCart: async (productId, inventoryId, quantity) => {
    await apiRequest("/cart/add-to-cart", {
      method: "POST",
      body: { productId, inventoryId, quantity },
    });
    await get().refreshCart();
  },

  updateQuantity: async (productId, quantity) => {
    await apiRequest(`/cart/items/${productId}`, {
      method: "PATCH",
      body: { quantity },
    });
    await get().refreshCart();
  },

  removeItem: async (productId) => {
    await apiRequest(`/cart/items/${productId}`, {
      method: "DELETE",
    });
    await get().refreshCart();
  },

  clearCart: async () => {
    await apiRequest("/cart", { method: "DELETE" });
    tokenStorage.clearCartSessionId();
    set({ items: [], itemCount: 0 });
  },

  resetLocalSession: () => {
    tokenStorage.clearCartSessionId();
    set({ items: [], itemCount: 0 });
  },
}));
