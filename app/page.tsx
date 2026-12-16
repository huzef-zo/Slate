"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeftRight, ChevronRight, Eye, EyeOff, History, PieChart, QrCode, Repeat, SplitSquareHorizontal } from "lucide-react";
import Screen from "@/components/shell/Screen";
import TxRow from "@/components/tx/TxRow";
import { AccountAvatar } from "@/components/add/TransferTiles";
import { ExchangeSheet, QrSheet, SplitSheet, ToBankSheet } from "@/components/home/QuickSheets";
import { TIER_GRADIENTS } from "@/lib/cards";
import { effectiveBalance, sortedTx, totalBalance } from "@/lib/derive";
import { greeting, longToday } from "@/lib/dates";
import { useFmt } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";
import { useSlate } from "@/lib/store";

const QUICK_ACTIONS = [
  { id: "bank", label: "To bank", icon: ArrowLeftRight },
  { id: "qr", label: "Pay by QR", icon: QrCode },
  { id: "split", label: "Split bill", icon: SplitSquareHorizontal },
  { id: "exchange", label: "Exchange", icon: Repeat },
] as const;

export default function HomePage() {
  const accounts = useSlate((s) => s.accounts);
  const cards = useSlate((s) => s.cards);
  const data = useSlate((s) => s);
  const fmt = useFmt();

  const [hidden, setHidden] = useState(false);
  const [sheet, setSheet] = useState<(typeof QUICK_ACTIONS)[number]["id"] | null>(null);

  const total = useMemo(() => totalBalance(data), [data]);
  const recent = useMemo(() => sortedTx(data.transactions).slice(0, 5), [data.transactions]);
  const primaryCard = cards[0];

  return (
    <Screen
      header={
        <div>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[13px] text-white/60">{longToday()}</p>
              <h1 className="mt-0.5 text-xl font-semibold text-white">{greeting()}</h1>
            </div>
            <div className="flex gap-2">
              <Link
                href="/activity"
                aria-label="Activity"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
              >
                <History size={17} strokeWidth={1.7} />
              </Link>
              <Link
                href="/analytics"
                aria-label="Analytics"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
              >
                <PieChart size={17} strokeWidth={1.7} />
              </Link>
            </div>
          </div>

          <div className="mt-5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-[13px] text-white/60">Total balance</p>
                <button
                  type="button"
                  aria-label={hidden ? "Show balance" : "Hide balance"}
                  onClick={() => {
                    playSfx("tick");
                    setHidden((h) => !h);
                  }}
                  className="text-white/60 active:text-white"
                >
                  {hidden ? <EyeOff size={14} strokeWidth={1.8} /> : <Eye size={14} strokeWidth={1.8} />}
                </button>
              </div>
              <p className="mt-1 font-semibold tabular-nums tracking-tight text-white [font-size:clamp(26px,8vw,34px)]">
                {hidden ? "•••••" : fmt(total)}
              </p>
              <p className="mt-1 text-xs text-white/45">
                Across {accounts.length} account{accounts.length === 1 ? "" : "s"}
              </p>
            </div>

            {primaryCard && (
              <Link
                href="/cards"
                className="relative block h-[56px] w-[88px] shrink-0 overflow-hidden rounded-[14px] border border-white/20 active:scale-95"
                style={{ background: primaryCard.color ?? TIER_GRADIENTS[primaryCard.tier] }}
                aria-label="Cards"
              >
                <span className="absolute top-2 left-2 h-3.5 w-5 rounded-[3px] bg-gold/80" />
                <span className="absolute bottom-1.5 left-2 text-[9px] font-medium tabular-nums text-ink/80">
                  •• {primaryCard.last4}
                </span>
              </Link>
            )}
          </div>
        </div>
      }
    >
      {/* quick actions — the video's white circle tiles */}
      <div className="flex items-start justify-between px-1">
        {QUICK_ACTIONS.map((a) => {
          const Icon = a.icon;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                playSfx("tick");
                setSheet(a.id);
              }}
              className="flex w-16 flex-col items-center gap-2"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-line bg-surface text-fg transition-transform active:scale-95">
                <Icon size={21} strokeWidth={1.5} />
              </div>
              <span className="text-[11px] font-medium text-fg-soft">{a.label}</span>
            </button>
          );
        })}
      </div>

      {/* accounts strip */}
      {accounts.length > 0 && (
        <div className="scroll-slate mt-6 -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {accounts.map((a) => (
            <div key={a.id} className="min-w-[148px] shrink-0 rounded-[18px] border border-line bg-surface p-3.5">
              <AccountAvatar account={a} size={36} />
              <p className="mt-2.5 truncate text-[13px] font-semibold text-fg">
                {a.name}
                {a.last4 ? ` ···· ${a.last4}` : ""}
              </p>
              <p className="text-[15px] font-semibold tabular-nums text-fg">
                {hidden ? "•••" : fmt(effectiveBalance(data, a.id))}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* recent transactions */}
      <div className="mt-7 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-fg">Recent transactions</h2>
        <Link href="/activity" className="flex items-center gap-0.5 text-xs font-medium text-fg-soft">
          See all <ChevronRight size={13} strokeWidth={2} />
        </Link>
      </div>
      <div className="mt-3 space-y-2.5">
        {recent.length === 0 && (
          <p className="rounded-card border border-dashed border-line bg-surface p-6 text-center text-sm text-fg-soft">
            Nothing yet — add your first expense.
          </p>
        )}
        {recent.map((tx) => (
          <motion.div key={tx.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <TxRow tx={tx} />
          </motion.div>
        ))}
      </div>

      <ToBankSheet open={sheet === "bank"} onClose={() => setSheet(null)} />
      <QrSheet open={sheet === "qr"} onClose={() => setSheet(null)} />
      <SplitSheet open={sheet === "split"} onClose={() => setSheet(null)} />
      <ExchangeSheet open={sheet === "exchange"} onClose={() => setSheet(null)} />
    </Screen>
  );
}
