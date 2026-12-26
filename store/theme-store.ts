import { create } from "zustand";

export type Theme = "light" | "dark";

const STORAGE_KEY = "velocity-theme";

type ThemeState = {
  theme: Theme;
  initTheme: () => void;
  setTheme: (next: Theme) => void;
  toggleTheme: () => void;
};

const applyThemeToDom = (next: Theme) => {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", next === "dark");
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
};

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: "light",
  initTheme: () => {
    if (typeof document === "undefined") return;
    const isDark = document.documentElement.classList.contains("dark");
    set({ theme: isDark ? "dark" : "light" });
  },
  setTheme: (next) => {
    applyThemeToDom(next);
    set({ theme: next });
  },
  toggleTheme: () => {
    const next: Theme = get().theme === "dark" ? "light" : "dark";
    applyThemeToDom(next);
    set({ theme: next });
  },
}));
