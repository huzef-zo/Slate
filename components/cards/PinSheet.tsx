"use client";

import { useState } from "react";
import Sheet from "@/components/ui/Sheet";
import { Fingerprint } from "lucide-react";
import { cn } from "@/lib/cn";
import { playSfx } from "@/lib/sound";
import type { Card } from "@/lib/types";

export interface PinSheetProps {
  card: Card | undefined;
  onClose: () => void;
}

/**
 * Card PIN sheet — four dot boxes + hold-to-reveal.
 * pointerdown reveals, pointerup/leave/cancel hides; long-press menus blocked.
 */
export default function PinSheet({ card, onClose }: PinSheetProps) {
  const [revealed, setRevealed] = useState(false);

  if (!card) return null;
  const pin = card.pin.split("");

  return (
    <Sheet open={Boolean(card)} onClose={onClose} title="Card PIN" subtitle={card.name}>
      <div className="mt-6 flex justify-center gap-3">
        {pin.map((d, i) => (
          <div
            key={i}
            className={cn(
              "flex h-16 w-12 items-center justify-center rounded-2xl border-[1.5px] text-xl font-semibold tabular-nums transition-colors",
              revealed ? "border-accent bg-surface text-fg" : "border-line bg-surface text-fg"
            )}
          >
            {revealed ? d : <span className="h-2.5 w-2.5 rounded-full bg-fg/70" />}
          </div>
        ))}
      </div>

      <button
        type="button"
        onPointerDown={() => {
          setRevealed(true);
          playSfx("tick");
        }}
        onPointerUp={() => setRevealed(false)}
        onPointerLeave={() => setRevealed(false)}
        onPointerCancel={() => setRevealed(false)}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Hold to reveal PIN"
        className="no-callout mt-6 flex w-full touch-manipulation items-center justify-center gap-2 rounded-pill bg-paper2 py-4 text-sm font-semibold text-fg transition-transform select-none active:scale-[0.99]"
      >
        <Fingerprint size={18} strokeWidth={1.7} />
        {revealed ? "Release to hide PIN" : "Hold to reveal PIN"}
      </button>
      <p className="mt-3 text-center text-xs text-fg-soft">
        The PIN stays hidden while the button is released.
      </p>
    </Sheet>
  );
}
