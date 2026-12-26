import { create } from "zustand";
import { ApiError, apiRequest, tokenStorage } from "@/lib/api";
import { useCartStore } from "@/store/cart-store";

export type AssistantProductCard = {
  id: string;
  slug: string | null;
  sku: string;
  name: string;
  brand: string | null;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  inventoryId: string | null;
  stock: number;
  averageRating: number;
  reviewCount: number;
  categoryName: string | null;
};

export type PendingCheckout = {
  cartSessionId: string;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  couponCode?: string | null;
  subtotal: number;
  discount: number;
  shippingFee: number;
  grandTotal: number;
  paymentMethod: "COD";
  items: Array<{
    productId: string;
    name: string;
    quantity: number;
    price: number;
    total: number;
  }>;
};

export type AssistantOrderSummary = {
  id: string;
  grandTotal: number;
  status: string;
  itemCount: number;
};

export type AssistantMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  products?: AssistantProductCard[];
  checkoutPreview?: PendingCheckout | null;
  orderCreated?: AssistantOrderSummary | null;
  requiresAuth?: boolean;
};

export type AssistantChatResponse = {
  reply: string;
  products: AssistantProductCard[];
  cartSessionId: string | null;
  cartUpdated: boolean;
  checkoutPreview: PendingCheckout | null;
  orderCreated: AssistantOrderSummary | null;
  navigateTo: string | null;
  uiAction?: "OPEN_BAG" | "CLOSE_BAG" | null;
  requiresAuth: boolean;
  mode: "ai" | "local";
};

type AssistantState = {
  open: boolean;
  thinking: boolean;
  messages: AssistantMessage[];
  pendingCheckout: PendingCheckout | null;
  openDock: () => void;
  closeDock: () => void;
  toggleDock: () => void;
  cancelPendingCheckout: () => void;
  clearChat: () => void;
  sendMessage: (
    text: string,
    options?: { confirmOrder?: boolean },
  ) => Promise<AssistantChatResponse | null>;
};

const WELCOME_MESSAGE: AssistantMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm Velocity AI, your personal shopping assistant. Ask me to find desk gear, show deals, add items to your bag, or checkout for you.",
};

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const useAssistantStore = create<AssistantState>((set, get) => ({
  open: false,
  thinking: false,
  messages: [WELCOME_MESSAGE],
  pendingCheckout: null,

  openDock: () => set({ open: true }),
  closeDock: () => set({ open: false }),
  toggleDock: () => set((s) => ({ open: !s.open })),
  cancelPendingCheckout: () => set({ pendingCheckout: null }),
  clearChat: () =>
    set({
      messages: [WELCOME_MESSAGE],
      pendingCheckout: null,
    }),

  sendMessage: async (text, options) => {
    const trimmed = text.trim();
    if (!trimmed || get().thinking) return null;

    const history = get()
      .messages.filter((m) => m.id !== "welcome")
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg: AssistantMessage = {
      id: uid(),
      role: "user",
      content: trimmed,
    };

    set((s) => ({
      messages: [...s.messages, userMsg],
      thinking: true,
    }));

    try {
      const res = await apiRequest<AssistantChatResponse>("/assistant/chat", {
        method: "POST",
        auth: true,
        body: {
          message: trimmed,
          history,
          cartSessionId: tokenStorage.getCartSessionId(),
          currentPath:
            typeof window !== "undefined" ? window.location.pathname : null,
          pendingCheckout: get().pendingCheckout,
          confirmOrder: Boolean(options?.confirmOrder),
        },
      });

      if (res.cartSessionId) {
        tokenStorage.setCartSessionId(res.cartSessionId);
      } else if (res.orderCreated) {
        tokenStorage.clearCartSessionId();
      }

      if (res.cartUpdated || res.orderCreated) {
        void useCartStore.getState().refreshCart();
      }
      if (res.uiAction === "OPEN_BAG") {
        useCartStore.getState().openDrawer();
      } else if (res.uiAction === "CLOSE_BAG") {
        useCartStore.getState().closeDrawer();
      }

      const assistantMsg: AssistantMessage = {
        id: uid(),
        role: "assistant",
        content: res.reply,
        products: res.products?.length ? res.products : undefined,
        checkoutPreview: res.checkoutPreview,
        orderCreated: res.orderCreated,
        requiresAuth: res.requiresAuth,
      };

      set((s) => ({
        messages: [...s.messages, assistantMsg],
        thinking: false,
        pendingCheckout: res.orderCreated
          ? null
          : res.checkoutPreview ?? (options?.confirmOrder ? null : s.pendingCheckout),
      }));

      return res;
    } catch (error) {
      const errText =
        error instanceof ApiError
          ? error.message
          : "Sorry, I couldn't reach Velocity AI right now. Please try again.";

      set((s) => ({
        messages: [
          ...s.messages,
          { id: uid(), role: "assistant", content: errText },
        ],
        thinking: false,
      }));
      return null;
    }
  },
}));
