"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { useMotionCfg } from "@/lib/motion";
import { playSfx } from "@/lib/sound";

export interface SegmentOption {
  id: string;
  label: string;
  icon?: LucideIcon;
  iconColor?: string;
}

export interface SegmentedProps {
  options: SegmentOption[];
  value: string;
  onChange: (id: string) => void;
  /** "ink" sits on the ink header (white active pill); "paper" sits on the paper body. */
  tone?: "ink" | "paper";
  ariaLabel?: string;
}

export default function Segmented({ options, value, onChange, tone = "ink", ariaLabel }: SegmentedProps) {
  const cfg = useMotionCfg();
  const layoutId = useId();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flex w-full rounded-pill p-1",
        tone === "ink" ? "bg-white/10 ring-1 ring-inset ring-white/10" : "bg-paper2 ring-1 ring-inset ring-line"
      )}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.id}
            role="tab"
            aria-selected={active}
            onClick={() => {
              if (!active) {
                playSfx("tick");
                onChange(opt.id);
              }
            }}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-1.5 rounded-pill px-2 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
              active ? "text-ink" : tone === "ink" ? "text-white/55" : "text-fg-soft"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-pill bg-surface shadow-[0_6px_18px_rgba(11,12,16,0.18)]"
                transition={cfg.segment}
              />
            )}
            {Icon && (
              <Icon
                size={15}
                strokeWidth={2}
                className="relative"
                style={{ color: opt.iconColor ?? undefined }}
              />
            )}
            <span className="relative">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
