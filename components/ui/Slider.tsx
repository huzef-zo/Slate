"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { playSfx } from "@/lib/sound";

export interface SliderProps {
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  className?: string;
}

/** Custom line slider — accent fill, white knob, pointer-capture driven. */
export default function Slider({ min, max, step = 1, value, onChange, ariaLabel, className }: SliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));

  const valueFromClientX = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return value;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const raw = min + ratio * (max - min);
    return Math.round(raw / step) * step;
  };

  return (
    <div className={cn("flex h-8 items-center", className)}>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          onChange(valueFromClientX(e.clientX));
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) onChange(valueFromClientX(e.clientX));
        }}
        onPointerUp={(e) => {
          e.currentTarget.releasePointerCapture(e.pointerId);
          playSfx("tick");
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(Math.max(min, Math.round((value - step) / step) * step));
          } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onChange(Math.min(max, Math.round((value + step) / step) * step));
          }
        }}
        className="relative h-8 w-full cursor-pointer touch-none select-none focus-visible:outline-none"
      >
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-pill bg-paper2" />
        <div
          className="absolute top-1/2 left-0 h-1.5 -translate-y-1/2 rounded-pill bg-accent"
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-line bg-surface shadow-[0_4px_10px_rgba(11,12,16,0.18)]"
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  );
}
