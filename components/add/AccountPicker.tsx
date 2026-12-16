"use client";

import { Check } from "lucide-react";
import Sheet from "@/components/ui/Sheet";
import { AccountAvatar } from "./TransferTiles";
import { cn } from "@/lib/cn";
import { effectiveBalance } from "@/lib/derive";
import { useFmt } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";
import { useSlate } from "@/lib/store";
import type { Account } from "@/lib/types";

export interface AccountPickerProps {
  open: boolean;
  title: string;
  onClose: () => void;
  onSelect: (account: Account) => void;
  selectedId?: string;
  excludeId?: string;
}

/** Account picker sheet — white rows with kind tiles and live derived balances. */
export default function AccountPicker({ open, title, onClose, onSelect, selectedId, excludeId }: AccountPickerProps) {
  const accounts = useSlate((s) => s.accounts);
  const data = useSlate((s) => s);
  const fmt = useFmt();
  const list = accounts.filter((a) => a.id !== excludeId);

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="mt-3 space-y-2">
        {list.length === 0 && (
          <p className="rounded-card border border-dashed border-line bg-surface p-6 text-center text-sm text-fg-soft">
            No accounts yet — add one in Profile → Accounts.
          </p>
        )}
        {list.map((a) => {
          const bal = effectiveBalance(data, a.id);
          const active = a.id === selectedId;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                playSfx("tick");
                onSelect(a);
                onClose();
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-card border p-3.5 text-left transition-colors",
                active ? "border-accent bg-surface" : "border-line bg-surface"
              )}
            >
              <AccountAvatar account={a} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-fg">
                  {a.name}
                  {a.last4 ? ` ···· ${a.last4}` : ""}
                </p>
                <p className="text-xs capitalize text-fg-soft">{a.kind}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums text-fg">{fmt(bal)}</p>
              {active && <Check size={17} strokeWidth={2.2} className="shrink-0 text-accent" />}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
