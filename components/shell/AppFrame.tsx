"use client";

import type { ReactNode } from "react";
import BottomNav from "./BottomNav";

/**
 * Phone column (max 430px) centered in a subtle device frame on desktop,
 * full-bleed on phones. Hosts the sheet/toast portal roots and the nav.
 */
export default function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full justify-center bg-[#E9E5DA] dark:bg-[#05060A]">
      <div className="relative flex h-dvh w-full max-w-phone flex-col overflow-hidden bg-paper sm:my-6 sm:h-[calc(100dvh-3rem)] sm:rounded-[44px] sm:border-[10px] sm:border-ink sm:shadow-[0_48px_90px_-24px_rgba(11,12,16,0.4)]">
        <div className="flex h-full min-h-0 flex-col">{children}</div>
        <BottomNav />
        <div id="slate-sheets" className="pointer-events-none absolute inset-0 z-[60]" />
        <div
          id="slate-toasts"
          className="pointer-events-none absolute inset-x-0 bottom-[6.75rem] z-[70] flex flex-col items-center gap-2 px-6"
        />
      </div>
    </div>
  );
}
