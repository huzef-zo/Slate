"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Fingerprint, Lock } from "lucide-react";
import { playSfx } from "@/lib/sound";

/** Simulated Face ID lock — gates the app until unlocked (each fresh load). */
export default function LockScreen({ appName, onUnlock }: { appName: string; onUnlock: () => void }) {
  const [scanning, setScanning] = useState(false);

  const unlock = () => {
    setScanning(true);
    playSfx("tick");
    window.setTimeout(() => {
      playSfx("success");
      onUnlock();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-ink px-8">
      <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white/10">
        {scanning && (
          <motion.span
            className="absolute inset-0 rounded-full border-2 border-white/50"
            animate={{ scale: [1, 1.55], opacity: [0.7, 0] }}
            transition={{ duration: 0.75, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        {scanning ? (
          <Fingerprint size={34} strokeWidth={1.5} className="text-white" />
        ) : (
          <Lock size={30} strokeWidth={1.5} className="text-white" />
        )}
      </div>
      <p className="mt-6 text-lg font-semibold text-white">{appName} is locked</p>
      <p className="mt-1 text-sm text-white/55">
        {scanning ? "Scanning Face ID…" : "Use Face ID to open your wallet"}
      </p>
      <button
        type="button"
        disabled={scanning}
        onClick={unlock}
        className="mt-8 rounded-pill bg-white px-8 py-3 text-sm font-semibold text-ink active:scale-95 disabled:opacity-60"
      >
        Unlock with Face ID
      </button>
    </div>
  );
}
