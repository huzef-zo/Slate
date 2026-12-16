"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { playSfx } from "@/lib/sound";

export interface IconTileProps {
  icon: LucideIcon;
  active?: boolean;
  size?: number;
  iconSize?: number;
  onClick?: () => void;
  label?: string;
  ariaLabel?: string;
  className?: string;
  silent?: boolean;
}

/**
 * The video's white circular icon tile — 1.5px line border, ink line icon;
 * selected/active fills solid accent with the accent-ink icon.
 */
export default function IconTile({
  icon: Icon,
  active = false,
  size = 56,
  iconSize = 22,
  onClick,
  ariaLabel,
  className,
  silent = false,
}: IconTileProps) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={active}
      onClick={() => {
        if (!silent) playSfx("tick");
        onClick?.();
      }}
      style={{ width: size, height: size }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper active:scale-95",
        active
          ? "border-transparent bg-accent text-accent-ink"
          : "border-line bg-surface text-fg",
        className
      )}
    >
      <Icon size={iconSize} strokeWidth={active ? 1.9 : 1.5} />
    </button>
  );
}
