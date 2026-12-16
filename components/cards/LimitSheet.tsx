"use client";

import { useEffect, useState } from "react";
import Sheet from "@/components/ui/Sheet";
import Slider from "@/components/ui/Slider";
import { useFmt } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";
import type { Card } from "@/lib/types";

export interface LimitSheetProps {
  card: Card | undefined;
  onClose: () => void;
}

const PRESETS = [5000, 10000, 25000, 50000];

/** Card limit sheet — live figure, slider, presets, Save. */
export default function LimitSheet({ card, onClose }: LimitSheetProps) {
  const setLimit = useSlate((s) => s.setLimit);
  const fmt = useFmt();
  const [value, setValue] = useState(5000);

  useEffect(() => {
    if (card) setValue(card.limit);
  }, [card]);

  if (!card) return null;

  const save = () => {
    setLimit(card.id, value);
    playSfx("success");
    toast(`${card.name} limit set to ${fmt(value)}`, { tone: "success" });
    onClose();
  };

  return (
    <Sheet open={Boolean(card)} onClose={onClose} title="Card limit" subtitle={card.name}>
      <p className="mt-3 text-center font-semibold tabular-nums tracking-tight text-fg [font-size:clamp(28px,8vw,36px)]">
        {fmt(value)}
      </p>
      <Slider
        className="mt-2"
        ariaLabel="Monthly card limit"
        min={500}
        max={100000}
        step={500}
        value={value}
        onChange={setValue}
      />
      <div className="mt-2 flex justify-between text-[11px] text-fg-soft">
        <span>{fmt(500)}</span>
        <span>{fmt(100000)}</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              playSfx("tick");
              setValue(p);
            }}
            className={
              "rounded-pill border-[1.5px] px-4 py-2 text-sm font-medium tabular-nums transition-colors " +
              (value === p
                ? "border-transparent bg-accent text-accent-ink"
                : "border-line bg-surface text-fg")
            }
          >
            {fmt(p)}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={save}
        className="mt-5 w-full rounded-pill bg-ink py-4 text-[15px] font-semibold text-white active:scale-[0.99]"
      >
        Save limit
      </button>
    </Sheet>
  );
}
