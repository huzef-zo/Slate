"use client";

import { ArrowLeftRight, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { SlateIcon } from "@/components/ui/Icon";
import { timeLabel } from "@/lib/dates";
import { useFmt } from "@/lib/hooks";
import { useSlate } from "@/lib/store";
import type { Tx } from "@/lib/types";

export interface TxRowProps {
  tx: Tx;
  onClick?: () => void;
  showTime?: boolean;
}

/** One activity row — white card, circle icon tile, typed amount, note + account. */
export default function TxRow({ tx, onClick, showTime = true }: TxRowProps) {
  const fmt = useFmt();
  const categories = useSlate((s) => s.categories);
  const accounts = useSlate((s) => s.accounts);

  const cat = categories.find((c) => c.id === tx.categoryId);
  const from = accounts.find((a) => a.id === tx.fromId);
  const to = accounts.find((a) => a.id === tx.toId);

  let label = cat?.label ?? "Transaction";
  let sub = tx.note ?? "";
  let icon = cat?.icon ?? "Wallet";
  let amount = <span />;

  if (tx.type === "expense") {
    if (!sub) sub = `${from?.name ?? "Account"}${showTime ? ` · ${timeLabel(tx.createdAt)}` : ""}`;
    amount = (
      <span className="flex shrink-0 items-center gap-1 font-semibold tabular-nums text-expense">
        <ArrowUpRight size={14} strokeWidth={2} aria-hidden />
        {fmt(tx.amount)}
      </span>
    );
    icon = cat?.icon ?? "ArrowUpRight";
  } else if (tx.type === "income") {
    if (!sub) sub = `${to?.name ?? "Account"}${showTime ? ` · ${timeLabel(tx.createdAt)}` : ""}`;
    amount = (
      <span className="flex shrink-0 items-center gap-1 font-semibold tabular-nums text-income">
        <ArrowDownLeft size={14} strokeWidth={2} aria-hidden />
        {fmt(tx.amount)}
      </span>
    );
    icon = cat?.icon ?? "ArrowDownLeft";
  } else {
    label = `To ${to?.name ?? "account"}`;
    sub = `From ${from?.name ?? "account"}${showTime ? ` · ${timeLabel(tx.createdAt)}` : ""}`;
    amount = (
      <span className="flex shrink-0 items-center gap-1 font-semibold tabular-nums text-transfer">
        <ArrowLeftRight size={13} strokeWidth={2} aria-hidden />
        {fmt(tx.amount)}
      </span>
    );
    icon = "ArrowLeftRight";
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-4 text-left transition-transform active:scale-[0.99]"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-line bg-surface text-fg">
        <SlateIcon name={icon} size={18} strokeWidth={1.5} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium text-fg">{label}</p>
        {sub && <p className="truncate text-xs text-fg-soft">{sub}</p>}
      </div>
      {amount}
    </button>
  );
}
