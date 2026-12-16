"use client";

import type { ReactNode } from "react";
import { Delete } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatTyped } from "@/lib/money";
import { useCurrencyCode } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";

export interface KeypadProps {
  value: string;
  onChange: (value: string) => void;
  onConfirm: () => void;
  confirmLabel?: string;
  confirmDisabled?: boolean;
  hint?: ReactNode;
  banner?: ReactNode;
}

/** Keypad engine — max 2 decimals, live formatted figure, black confirm bar. */
export default function Keypad({
  value,
  onChange,
  onConfirm,
  confirmLabel,
  confirmDisabled = false,
  hint,
  banner,
}: KeypadProps) {
  const currency = useCurrencyCode();

  const press = (key: string) => {
    playSfx("tick");
    if (key === "back") {
      onChange(value.length <= 1 ? "" : value.slice(0, -1));
      return;
    }
    if (key === ".") {
      if (value.includes(".")) return;
      onChange(value === "" ? "0." : `${value}.`);
      return;
    }
    if (value.includes(".")) {
      const dec = value.split(".")[1] ?? "";
      if (dec.length >= 2) return;
      onChange(`${value}${key}`);
      return;
    }
    if (value === "0") {
      onChange(key);
      return;
    }
    if (value.length >= 9) return;
    onChange(`${value}${key}`);
  };

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];

  return (
    <div className="select-none">
      <div className="mb-1 text-center">
        <p
          className={cn(
            "font-semibold tabular-nums tracking-tight text-fg [font-size:clamp(28px,8.5vw,38px)]",
            value === "" && "text-fg-soft"
          )}
        >
          {formatTyped(value === "" ? "0" : value, currency)}
        </p>
        {banner}
        {hint && <div className="mt-1.5 text-xs text-fg-soft">{hint}</div>}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-1">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            aria-label={k === "back" ? "Backspace" : k === "." ? "Decimal point" : `Digit ${k}`}
            onClick={() => press(k)}
            className={cn(
              "flex h-[58px] items-center justify-center rounded-2xl text-[22px] font-medium text-fg transition-colors active:bg-paper2",
              k === "back" && "text-fg-soft"
            )}
          >
            {k === "back" ? <Delete size={22} strokeWidth={1.6} /> : k}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={confirmDisabled}
        onClick={() => {
          playSfx("tick");
          onConfirm();
        }}
        className="mt-3 w-full rounded-pill bg-ink py-4 text-[15px] font-semibold text-white transition-opacity active:scale-[0.99] disabled:opacity-35"
      >
        {confirmLabel ?? "Confirm"}
      </button>
    </div>
  );
}
