import { useEffect, useState } from "react";
import type { Transition } from "framer-motion";
import { useSlate } from "./store";

export interface MotionCfg {
  level: number;
  enabled: boolean;
  spring: Transition;
  flip: Transition;
  segment: Transition;
  toast: Transition;
}

/**
 * Motion intensity 0-100 (default 70 → spring {stiffness 334, damping 24},
 * flip 600ms, segmented 250ms, toast 350ms) and prefers-reduced-motion aware.
 */
export function useMotionCfg(): MotionCfg {
  const level = useSlate((s) => s.settings.motion);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const t = reduced ? 0 : level;
  if (t <= 0) {
    const off: Transition = { duration: 0 };
    return { level: t, enabled: false, spring: off, flip: off, segment: off, toast: off };
  }
  const f = t / 100;
  const spring: Transition = { type: "spring", stiffness: 200 + 190 * f, damping: 30 - 8 * f };
  const dur = (base: number) => base * (1.45 - 0.65 * f);
  return {
    level: t,
    enabled: true,
    spring,
    flip: { duration: dur(0.6), ease: [0.3, 0.7, 0.3, 1] },
    segment: { duration: dur(0.25), ease: "easeOut" },
    toast: { duration: dur(0.35), ease: "easeOut" },
  };
}
