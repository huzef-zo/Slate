"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface ScreenProps {
  header: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Fixed ink header block with rounded bottom corners over the scrollable
 * paper body — content slides under the header's corners as it scrolls.
 */
export default function Screen({ header, children, className }: ScreenProps) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="relative z-10 shrink-0 rounded-b-[26px] bg-ink px-5 pb-6 pt-[max(1.1rem,env(safe-area-inset-top))] text-white shadow-[0_14px_34px_-16px_rgba(11,12,16,0.55)]">
        {header}
      </div>
      <div
        className={cn(
          "scroll-slate relative -mt-[26px] flex-1 overflow-y-auto overscroll-contain px-5 pb-36 pt-[calc(26px+1rem)]",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}
