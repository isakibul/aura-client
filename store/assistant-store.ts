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
  mode?: "ai" | "local";
};

export type AssistantChatResponse = {
  reply: string;
  speechText: string;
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

export type VoiceLanguage = "en-US" | "bn-BD";

type AssistantState = {
  open: boolean;
  thinking: boolean;
  language: VoiceLanguage;
  muted: boolean;
  handsFree: boolean;
  mode: "ai" | "local" | null;
  messages: AssistantMessage[];
  pendingCheckout: PendingCheckout | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  setLanguage: (lang: VoiceLanguage) => void;
  toggleMuted: () => void;
  toggleHandsFree: () => void;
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
    "Hi! I'm Velocity AI, your personal voice shopper. Tell me what desk gear you're looking for, ask what's on sale, add items to your bag, or say checkout when you're ready.",
};

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const useAssistantStore = create<AssistantState>((set, get) => ({
  open: false,
  thinking: false,
  language: "en-US",
  muted: false,
  handsFree: false,
  mode: null,
  messages: [WELCOME_MESSAGE],
  pendingCheckout: null,

  openDrawer: () => set({ open: true }),
  closeDrawer: () => set({ open: false }),
  toggleDrawer: () => set((s) => ({ open: !s.open })),
  setLanguage: (language) => set({ language }),
  toggleMuted: () => set((s) => ({ muted: !s.muted })),
  toggleHandsFree: () => set((s) => ({ handsFree: !s.handsFree })),
  cancelPendingCheckout: () => set({ pendingCheckout: null }),
  clearChat: () =>
    set({
      messages: [WELCOME_MESSAGE],
      pendingCheckout: null,
      mode: null,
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
          language: get().language,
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
        mode: res.mode,
      };

      set((s) => ({
        messages: [...s.messages, assistantMsg],
        thinking: false,
        mode: res.mode,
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
