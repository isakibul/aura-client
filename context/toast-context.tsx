"use client";

import React, { createContext, useCallback, useContext } from "react";
import { Toaster, toast } from "sonner";
import { useTheme } from "@/context/theme-context";

type ToastType = "success" | "error" | "info";

type ToastContextValue = {
  showToast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    if (type === "success") {
      toast.success(message);
    } else if (type === "error") {
      toast.error(message);
    } else {
      toast.info(message);
    }
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <Toaster
        position="top-center"
        richColors
        closeButton
        theme={theme}
        toastOptions={{
          duration: 3500,
          style: {
            fontFamily: "var(--font-space-grotesk), system-ui, sans-serif",
          },
        }}
      />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
