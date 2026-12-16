"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useSlate } from "@/lib/store";
import { ensureAudio } from "@/lib/sound";
import { contrastInk } from "@/lib/color";
import ToastHost from "@/components/ui/Toast";
import PwaProvider from "@/components/pwa/PwaProvider";
import LockScreen from "./LockScreen";
import { Wallet } from "lucide-react";

function Splash({ appName }: { appName: string }) {
  return (
    <div className="flex h-dvh w-full items-center justify-center bg-ink">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-white/10">
          <Wallet size={26} strokeWidth={1.6} className="text-white" />
        </div>
        <p className="text-lg font-semibold text-white">{appName}</p>
        <p className="text-sm text-white/50">Video-locked wallet</p>
      </div>
    </div>
  );
}

export default function Providers({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const settings = useSlate((s) => s.settings);

  // Hydrate the persisted store once, on the client, behind a splash gate.
  useEffect(() => {
    const unsub = useSlate.persist.onFinishHydration(() => setReady(true));
    void useSlate.persist.rehydrate();
    if (useSlate.persist.hasHydrated()) setReady(true);
    return unsub;
  }, []);

  // Apply live customization: dark class, accent variables, document title.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", settings.dark);
    root.style.setProperty("--c-accent", settings.accent);
    root.style.setProperty("--c-accent-ink", contrastInk(settings.accent));
    document.title = `${settings.appName} · Wallet`;
  }, [settings]);

  // AudioContext must be created inside the first user gesture.
  useEffect(() => {
    const init = () => ensureAudio();
    window.addEventListener("pointerdown", init, { once: true, passive: true });
    return () => window.removeEventListener("pointerdown", init);
  }, []);

  if (!ready) return <Splash appName={settings.appName} />;

  return (
    <>
      {children}
      <ToastHost />
      <PwaProvider />
      {settings.faceId && !unlocked && (
        <LockScreen appName={settings.appName} onUnlock={() => setUnlocked(true)} />
      )}
    </>
  );
}
