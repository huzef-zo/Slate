"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Gauge, KeyRound, Pencil, ShieldAlert, SlidersHorizontal, Snowflake } from "lucide-react";
import Screen from "@/components/shell/Screen";
import CardStack from "@/components/cards/CardStack";
import CardEditor from "@/components/cards/CardEditor";
import LimitSheet from "@/components/cards/LimitSheet";
import PinSheet from "@/components/cards/PinSheet";
import Sheet from "@/components/ui/Sheet";
import Switch from "@/components/ui/Switch";
import { SlateIcon } from "@/components/ui/Icon";
import { chartHue } from "@/lib/categories";
import { copyText } from "@/lib/clipboard";
import { daysUntilReset } from "@/lib/dates";
import { useFmt } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";
import type { Card, CardSettings } from "@/lib/types";

export default function CardsPage() {
  const cards = useSlate((s) => s.cards);
  const toggleFreeze = useSlate((s) => s.toggleFreeze);
  const setCardDetails = useSlate((s) => s.setCardDetails);
  const toggleCardSetting = useSlate((s) => s.toggleCardSetting);
  const fmt = useFmt();

  const [active, setActive] = useState(0);
  const [limitCard, setLimitCard] = useState<Card | null>(null);
  const [pinCard, setPinCard] = useState<Card | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [lostCard, setLostCard] = useState<Card | null>(null);

  const idx = Math.min(active, Math.max(0, cards.length - 1));
  const card = cards[idx];

  const totalSpent = useMemo(() => cards.reduce((s, c) => s + c.spent, 0), [cards]);

  const onCopy = async (text: string, label: string) => {
    const ok = await copyText(text);
    playSfx("tick");
    toast(ok ? `${label} copied` : "Copy failed", { tone: ok ? "success" : "error" });
  };

  const reportLost = () => {
    if (!lostCard) return;
    if (!lostCard.frozen) toggleFreeze(lostCard.id);
    playSfx("freeze");
    toast(`${lostCard.name} card frozen — replacement requested`, { tone: "error" });
    setLostCard(null);
  };

  const pct = card && card.limit > 0 ? Math.min(100, (card.spent / card.limit) * 100) : 0;
  const left = card ? card.limit - card.spent : 0;

  return (
    <Screen
      header={
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-white">Cards</h1>
            <p className="mt-0.5 text-[13px] text-white/55">
              {cards.length} card{cards.length === 1 ? "" : "s"} · {fmt(totalSpent)} spent
            </p>
          </div>
          <button
            type="button"
            aria-label="Manage cards"
            onClick={() => {
              playSfx("tick");
              setEditorOpen(true);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
          >
            <Pencil size={16} strokeWidth={1.7} />
          </button>
        </div>
      }
    >
      {cards.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-surface p-8 text-center">
          <p className="text-sm text-fg-soft">No cards yet.</p>
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="mt-4 rounded-pill bg-ink px-6 py-3 text-sm font-semibold text-white"
          >
            Create a card
          </button>
        </div>
      ) : (
        <>
          <CardStack cards={cards} activeIndex={idx} onSelect={setActive} onCopy={onCopy} />

          {/* dots */}
          <div className="mt-3 flex justify-center gap-1.5">
            {cards.map((c, i) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Show ${c.name}`}
                onClick={() => setActive(i)}
                className={
                  "h-1.5 rounded-pill transition-all " +
                  (i === idx ? "w-5 bg-ink dark:bg-white" : "w-1.5 bg-ink/15 dark:bg-white/20")
                }
              />
            ))}
          </div>

          {/* frozen banner */}
          <AnimatePresence>
            {card.frozen && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="mt-4 flex items-center justify-center gap-2 rounded-pill bg-ink px-4 py-2.5 text-[13px] font-medium text-white"
              >
                <Snowflake size={14} strokeWidth={1.8} />
                Card frozen — unfreeze to use it again
              </motion.div>
            )}
          </AnimatePresence>

          {/* actions */}
          <div className="mt-6 flex items-start justify-between px-1">
            <CardAction
              label={card.frozen ? "Unfreeze" : "Freeze"}
              icon={Snowflake}
              active={card.frozen}
              onClick={() => {
                playSfx(card.frozen ? "success" : "freeze");
                toggleFreeze(card.id);
                toast(card.frozen ? `${card.name} unfrozen` : `${card.name} frozen`, {
                  tone: card.frozen ? "success" : "default",
                });
              }}
            />
            <CardAction
              label={card.showDetails ? "Hide" : "Details"}
              icon={card.showDetails ? EyeOff : Eye}
              active={card.showDetails}
              onClick={() => setCardDetails(card.id, !card.showDetails)}
            />
            <CardAction
              label="Limit"
              icon={Gauge}
              onClick={() => setLimitCard(card)}
            />
            <CardAction label="PIN" icon={KeyRound} onClick={() => setPinCard(card)} />
          </div>

          {/* spending panel */}
          <section className="mt-6 rounded-card border border-line bg-surface p-5">
            <div className="flex items-baseline justify-between">
              <p className="text-sm text-fg-soft">Spending this month</p>
              <p className="text-xs tabular-nums text-fg-soft">
                {fmt(card.spent)} of {fmt(card.limit)}
              </p>
            </div>
            <p className="mt-1 font-semibold tabular-nums tracking-tight text-fg [font-size:clamp(26px,8vw,32px)]">
              {fmt(card.spent)}
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-pill bg-paper2">
              <div
                className={"h-full rounded-pill transition-all " + (card.spent > card.limit ? "bg-expense" : "bg-accent")}
                style={{ width: `${Math.max(3, pct)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-fg-soft">
              {left >= 0 ? `${fmt(left)} left` : `${fmt(-left)} over limit`} · resets in {daysUntilReset()} days
            </p>

            {card.cats.length > 0 && (
              <>
                <div className="mt-4 flex h-2 gap-px overflow-hidden rounded-pill">
                  {card.cats.map((c, i) => (
                    <div
                      key={c.label}
                      style={{ width: `${(c.amt / card.spent) * 100}%`, background: chartHue(i) }}
                    />
                  ))}
                </div>
                <div className="mt-4 space-y-2.5">
                  {card.cats.map((c, i) => (
                    <div key={c.label} className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-line text-fg">
                        <SlateIcon name={c.icon} size={14} strokeWidth={1.5} />
                      </div>
                      <p className="min-w-0 flex-1 truncate text-sm text-fg">{c.label}</p>
                      <p className="text-sm font-medium tabular-nums text-fg">{fmt(c.amt)}</p>
                      <p className="w-11 text-right text-xs tabular-nums text-fg-soft">
                        {Math.round((c.amt / card.spent) * 100)}%
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* card settings */}
          <section className="mt-4 rounded-card border border-line bg-surface p-5">
            <p className="text-sm font-semibold text-fg">Card settings</p>
            <div className="mt-3 space-y-3">
              {(
                [
                  ["contactless", "Contactless"],
                  ["online", "Online payments"],
                  ["atm", "ATM withdrawals"],
                  ["alerts", "Spending alerts"],
                ] as Array<[keyof CardSettings, string]>
              ).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between">
                  <p className="text-sm text-fg">{label}</p>
                  <Switch
                    ariaLabel={label}
                    checked={card.settings[key]}
                    onChange={() => toggleCardSetting(card.id, key)}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* report lost/stolen */}
          <button
            type="button"
            onClick={() => setLostCard(card)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-pill border-[1.5px] border-expense/40 py-4 text-sm font-semibold text-expense active:scale-[0.99]"
          >
            <ShieldAlert size={16} strokeWidth={1.8} />
            Report lost or stolen
          </button>
        </>
      )}

      <LimitSheet card={limitCard ?? undefined} onClose={() => setLimitCard(null)} />
      <PinSheet card={pinCard ?? undefined} onClose={() => setPinCard(null)} />
      <CardEditor open={editorOpen} onClose={() => setEditorOpen(false)} />

      <Sheet open={lostCard !== null} onClose={() => setLostCard(null)} title="Report card lost or stolen?">
        <p className="mt-2 text-sm leading-relaxed text-fg-soft">
          We’ll freeze <span className="font-semibold text-fg">{lostCard?.name} ·••• {lostCard?.last4}</span>{" "}
          immediately so no payments can go through, and start a replacement.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => setLostCard(null)}
            className="flex-1 rounded-pill border-[1.5px] border-line bg-surface py-3.5 text-sm font-semibold text-fg"
          >
            Keep card
          </button>
          <button
            type="button"
            onClick={reportLost}
            className="flex-1 rounded-pill bg-expense py-3.5 text-sm font-semibold text-white"
          >
            Report &amp; freeze
          </button>
        </div>
      </Sheet>
    </Screen>
  );
}

function CardAction({
  label,
  icon: Icon,
  onClick,
  active = false,
}: {
  label: string;
  icon: typeof Snowflake;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} className="flex w-16 flex-col items-center gap-2">
      <div
        className={
          "flex h-[52px] w-[52px] items-center justify-center rounded-full border-[1.5px] transition-colors " +
          (active ? "border-transparent bg-accent text-accent-ink" : "border-line bg-surface text-fg")
        }
      >
        <Icon size={20} strokeWidth={active ? 1.9 : 1.5} />
      </div>
      <span className={"text-[11px] font-medium " + (active ? "text-fg" : "text-fg-soft")}>{label}</span>
    </button>
  );
}
