"use client";

import { ArrowDown, Plus } from "lucide-react";
import { SlateIcon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { effectiveBalance } from "@/lib/derive";
import { useFmt } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";
import { useSlate } from "@/lib/store";
import type { Account } from "@/lib/types";

export const KIND_ICONS: Record<Account["kind"], string> = {
  cash: "Banknote",
  bank: "Landmark",
  savings: "PiggyBank",
  card: "CreditCard",
};

export function AccountAvatar({ account, size = 44 }: { account: Account; size?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-line bg-surface text-fg"
      style={{ width: size, height: size }}
    >
      <SlateIcon name={KIND_ICONS[account.kind]} size={Math.round(size * 0.42)} strokeWidth={1.5} />
    </div>
  );
}

export interface TransferTilesProps {
  from: Account | undefined;
  to: Account | undefined;
  onPick: (which: "from" | "to") => void;
}

/** Transfer tiles — two white cards with ink rounded-square plus buttons and an ink arrow. */
export default function TransferTiles({ from, to, onPick }: TransferTilesProps) {
  const fmt = useFmt();
  const data = useSlate((s) => s);

  const bal = (a: Account | undefined): number | undefined =>
    a === undefined ? undefined : effectiveBalance(data, a.id);

  return (
    <div className="space-y-0">
      <TransferTile account={from} label="From" balance={bal(from)} fmt={fmt} onPlus={() => onPick("from")} />
      <div className="relative z-10 -my-3 flex justify-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-white shadow-[0_8px_20px_rgba(11,12,16,0.35)]">
          <ArrowDown size={18} strokeWidth={1.8} />
        </div>
      </div>
      <TransferTile account={to} label="To" balance={bal(to)} fmt={fmt} onPlus={() => onPick("to")} />
    </div>
  );
}

interface TransferTileProps {
  account: Account | undefined;
  label: string;
  balance: number | undefined;
  fmt: (n: number) => string;
  onPlus: () => void;
}

function TransferTile({ account, label, balance, fmt, onPlus }: TransferTileProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-card p-4",
        account ? "border border-line bg-surface" : "border-[1.5px] border-dashed border-line bg-surface/60"
      )}
    >
      {account ? (
        <AccountAvatar account={account} />
      ) : (
        <div className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-dashed border-line">
          <Plus size={16} strokeWidth={1.6} className="text-fg-soft" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-soft">{label}</p>
        {account ? (
          <>
            <p className="truncate text-[15px] font-semibold text-fg">
              {account.name}
              {account.last4 ? ` ···· ${account.last4}` : ""}
            </p>
            <p className="text-xs tabular-nums text-fg-soft">{fmt(balance ?? 0)}</p>
          </>
        ) : (
          <p className="text-[15px] font-medium text-fg-soft">Choose an account</p>
        )}
      </div>
      <button
        type="button"
        aria-label={`Change ${label} account`}
        onClick={() => {
          playSfx("tick");
          onPlus();
        }}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-plus bg-ink text-white transition-transform active:scale-95"
      >
        <Plus size={18} strokeWidth={2} />
      </button>
    </div>
  );
}
