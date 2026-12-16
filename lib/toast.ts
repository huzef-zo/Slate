import { create } from "zustand";
import type { ToastAction } from "./types";

export type ToastTone = "default" | "success" | "error";

export interface ToastItem {
  id: number;
  message: string;
  action?: ToastAction;
  tone: ToastTone;
}

interface ToastState {
  items: ToastItem[];
  push: (item: Omit<ToastItem, "id">) => void;
  dismiss: (id: number) => void;
}

const timers = new Map<number, ReturnType<typeof setTimeout>>();
let seq = 0;
const MAX_TOASTS = 2;
const TOAST_MS = 3000;

export const useToasts = create<ToastState>()((set, get) => ({
  items: [],
  push: (item) => {
    const id = ++seq;
    let items = [...get().items, { ...item, id }];
    // max 2 visible: evict the oldest, clearing its timer
    while (items.length > MAX_TOASTS) {
      const oldest = items.shift();
      if (oldest) {
        const t = timers.get(oldest.id);
        if (t) {
          clearTimeout(t);
          timers.delete(oldest.id);
        }
      }
    }
    set({ items });
    const timer = setTimeout(() => {
      timers.delete(id);
      set((s) => ({ items: s.items.filter((t) => t.id !== id) }));
    }, TOAST_MS);
    timers.set(id, timer);
  },
  dismiss: (id) => {
    const t = timers.get(id);
    if (t) {
      clearTimeout(t);
      timers.delete(id);
    }
    set((s) => ({ items: s.items.filter((t) => t.id !== id) }));
  },
}));

export function toast(
  message: string,
  opts?: { action?: ToastAction; tone?: ToastTone }
): void {
  useToasts.getState().push({ message, action: opts?.action, tone: opts?.tone ?? "default" });
}
