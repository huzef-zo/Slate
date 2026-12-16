"use client";

import { useEffect } from "react";
import { usePwa } from "@/lib/pwa";
import type { BeforeInstallPromptEvent } from "@/lib/pwa";

/** Registers the cache-first shell service worker and captures the install prompt. */
export default function PwaProvider() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      const t = window.setTimeout(() => {
        void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      }, 1500);
      return () => window.clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      usePwa.setState({ deferred: e as BeforeInstallPromptEvent, canInstall: true });
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  return null;
}
