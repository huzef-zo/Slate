"use client";

import { motion } from "framer-motion";
import { Copy, Wifi } from "lucide-react";
import { cardBackground } from "@/lib/cards";
import { useMotionCfg } from "@/lib/motion";
import { useSlate } from "@/lib/store";
import type { Card } from "@/lib/types";

export interface CardFaceProps {
  card: Card;
  flipped: boolean;
  onCopy?: (text: string, label: string) => void;
}

/**
 * A card with front + back faces. Details flips it 3D (rotateY 180,
 * preserve-3d, backface hidden) revealing magstripe, PAN, VALID THRU, CVV.
 */
export default function CardFace({ card, flipped, onCopy }: CardFaceProps) {
  const cfg = useMotionCfg();
  const appName = useSlate((s) => s.settings.appName);
  const bg = cardBackground(card);

  const copyBtn = (text: string, label: string) => (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={() => onCopy?.(text, label)}
      className="rounded-full bg-ink/80 p-2 text-white transition-transform active:scale-90"
    >
      <Copy size={13} strokeWidth={1.8} />
    </button>
  );

  return (
    <div className="relative h-[212px] w-full" style={{ perspective: 1000 }}>
      <motion.div
        className="absolute inset-0 [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={cfg.flip}
      >
        {/* ——— front ——— */}
        <div
          className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-card border border-black/10 p-5 [backface-visibility:hidden]"
          style={{ background: bg }}
        >
          <div className="flex items-start justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/60">{appName}</p>
            <span
              className={
                "rounded-pill border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ink/70 " +
                (card.kind === "Virtual" ? "border-dashed border-ink/35" : "border-ink/25")
              }
            >
              {card.kind}
            </span>
          </div>
          <div className="flex items-end justify-between">
            <div className="relative h-7 w-10 rounded-md bg-gradient-to-br from-[#F5E1A4] to-[#C9A24B]">
              <div className="absolute inset-x-1.5 top-1/2 h-[3px] -translate-y-1/2 rounded bg-black/15" />
            </div>
            {card.settings.contactless && (
              <Wifi size={18} strokeWidth={1.6} className="rotate-90 text-ink/60" />
            )}
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[10px] uppercase tracking-[0.18em] text-ink/55">{card.label}</p>
              <p className="truncate text-lg font-semibold text-ink">{card.name}</p>
            </div>
            <p className="shrink-0 font-medium tracking-wider tabular-nums text-ink/85">•••• {card.last4}</p>
          </div>
        </div>

        {/* ——— back ——— */}
        <div
          className="absolute inset-0 overflow-hidden rounded-card border border-black/10 [backface-visibility:hidden] [transform:rotateY(180deg)]"
          style={{ background: bg }}
        >
          <div className="absolute inset-0 bg-black/15" />
          <div className="relative flex h-full flex-col p-0">
            <div className="mt-5 h-10 w-full bg-[#0B0C10]" />
            <div className="flex flex-1 flex-col justify-between px-5 pb-5 pt-4">
              <div className="flex items-center justify-between rounded-lg bg-white/85 px-3 py-1.5">
                <span className="truncate italic text-sm text-fg/70">{card.name}</span>
                <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-fg/50">
                  {card.tier}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-ink/55">Card number</p>
                  <p className="truncate font-semibold tracking-wide tabular-nums text-ink">{card.pan}</p>
                </div>
                {copyBtn(card.pan, "card number")}
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="flex gap-6">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-ink/55">Valid thru</p>
                    <p className="font-semibold tabular-nums text-ink">{card.exp}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-ink/55">CVV</p>
                    <p className="font-semibold tabular-nums text-ink">{card.cvv}</p>
                  </div>
                </div>
                {copyBtn(card.cvv, "CVV")}
              </div>
              <p className="text-[10px] text-ink/50">{card.kind} card · tap the card or “Hide” to flip back</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
