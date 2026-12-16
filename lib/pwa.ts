import { create } from "zustand";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaState {
  deferred: BeforeInstallPromptEvent | null;
  canInstall: boolean;
  install: () => Promise<void>;
}

export const usePwa = create<PwaState>()((set, get) => ({
  deferred: null,
  canInstall: false,
  install: async () => {
    const d = get().deferred;
    if (!d) return;
    await d.prompt();
    set({ deferred: null, canInstall: false });
  },
}));
