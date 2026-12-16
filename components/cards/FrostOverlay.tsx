"use client";

import { motion } from "framer-motion";
import { Snowflake } from "lucide-react";

interface Flake {
  x: number;
  y0: number;
  y1: number;
  dx: number;
  s: number;
  d: number;
  delay: number;
  r: number;
}

/** 24 deterministic drifting snowflakes (no Math.random → stable renders). */
const FLAKES: Flake[] = Array.from({ length: 24 }, (_, i) => ({
  x: ((i * 41) % 92) + 3,
  y0: -(((i * 17) % 30) + 6),
  y1: 200 + ((i * 13) % 34),
  dx: ((i * 29) % 44) - 22,
  s: 7 + (i % 3) * 3,
  d: 5 + ((i * 7) % 5),
  delay: ((i * 11) % 40) / 10,
  r: 40 + ((i * 19) % 90),
}));

/**
 * Freeze frost overlay — desaturated blur, drifting snowflakes and the
 * "Frozen" pill over the card.
 */
export default function FrostOverlay({ drifting }: { drifting: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-card bg-ice/25 [backdrop-filter:blur(2.5px)_saturate(0.55)]">
      {FLAKES.map((f, i) =>
        drifting ? (
          <motion.span
            key={i}
            className="absolute"
            style={{ left: `${f.x}%` }}
            initial={{ y: f.y0, x: 0, opacity: 0, rotate: 0 }}
            animate={{ y: f.y1, x: f.dx, opacity: [0, 0.9], rotate: f.r }}
            transition={{ duration: f.d, repeat: Infinity, delay: f.delay, ease: "linear" }}
          >
            <Snowflake size={f.s} strokeWidth={1.6} className="text-white/95" />
          </motion.span>
        ) : (
          <span key={i} className="absolute text-white/90" style={{ left: `${f.x}%`, top: `${f.y1 / 2.6}%` }}>
            <Snowflake size={f.s} strokeWidth={1.6} />
          </span>
        )
      )}
      <span className="absolute top-3 left-3 flex items-center gap-1 rounded-pill bg-ice px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-ink">
        <Snowflake size={10} strokeWidth={2} className="text-ink" />
        Frozen
      </span>
    </div>
  );
}
