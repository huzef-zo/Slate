"use client";

import { useState } from "react";
import { Pause, Play, Trash2, Zap } from "lucide-react";
import Sheet from "@/components/ui/Sheet";
import Keypad from "@/components/ui/Keypad";
import AccountPicker from "@/components/add/AccountPicker";
import Slider from "@/components/ui/Slider";
import { effectiveBalance } from "@/lib/derive";
import { useFmt } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";
import type { Account } from "@/lib/types";

export interface ScheduledManagerProps {
  open: boolean;
  onClose: () => void;
}

/** Scheduled transfers — pause/resume, delete (undo), run-now, persisted. */
export default function ScheduledManager({ open, onClose }: ScheduledManagerProps) {
  const accounts = useSlate((s) => s.accounts);
  const scheduled = useSlate((s) => s.scheduled);
  const data = useSlate((s) => s);
  const addScheduled = useSlate((s) => s.addScheduled);
  const updateScheduled = useSlate((s) => s.updateScheduled);
  const removeScheduled = useSlate((s) => s.removeScheduled);
  const restoreScheduled = useSlate((s) => s.restoreScheduled);
  const transfer = useSlate((s) => s.transfer);
  const deleteTx = useSlate((s) => s.deleteTx);
  const fmt = useFmt();

  const [adding, setAdding] = useState(false);
  const [fromId, setFromId] = useState<string | undefined>(undefined);
  const [toId, setToId] = useState<string | undefined>(undefined);
  const [amountRaw, setAmountRaw] = useState("");
  const [day, setDay] = useState(5);
  const [picker, setPicker] = useState<null | "from" | "to">(null);

  const from = accounts.find((a) => a.id === fromId);
  const to = accounts.find((a) => a.id === toId);
  const amount = parseFloat(amountRaw) || 0;

  const create = () => {
    if (!fromId || !toId || fromId === toId) {
      toast("Choose two different accounts.", { tone: "error" });
      return;
    }
    addScheduled({ fromId, toId, amount, day, paused: false, note: "Scheduled" });
    playSfx("success");
    toast(`Scheduled ${fmt(amount)} on day ${day}`, { tone: "success" });
    setAdding(false);
    setAmountRaw("");
    setFromId(undefined);
    setToId(undefined);
    setDay(5);
  };

  const runNow = (item: typeof scheduled[number]) => {
    const res = transfer({ amount: item.amount, fromId: item.fromId, toId: item.toId, note: "Scheduled run", date: new Date().toISOString().slice(0, 10) });
    if (!res.ok) {
      toast(res.error, { tone: "error" });
      return;
    }
    playSfx("success");
    toast(`Ran ${fmt(item.amount)} now`, {
      tone: "success",
      action: { label: "Undo", run: () => void deleteTx(res.tx.id) },
    });
  };

  const nameOf = (id: string): string => accounts.find((a) => a.id === id)?.name ?? "Account";
  const bal = (a: Account | undefined): string => (a ? fmt(effectiveBalance(data, a.id)) : "");

  return (
    <Sheet open={open} onClose={onClose} title="Scheduled transfers">
      {!adding ? (
        <div className="mt-3">
          <div className="space-y-2.5">
            {scheduled.length === 0 && (
              <p className="rounded-card border border-dashed border-line bg-surface p-6 text-center text-sm text-fg-soft">
                Nothing scheduled yet.
              </p>
            )}
            {scheduled.map((item) => (
              <div key={item.id} className="rounded-card border border-line bg-surface p-3.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={item.paused ? "Resume" : "Pause"}
                    onClick={() => {
                      playSfx("tick");
                      updateScheduled(item.id, { paused: !item.paused });
                    }}
                    className={
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors " +
                      (item.paused ? "border-line bg-surface text-fg-soft" : "border-transparent bg-accent text-accent-ink")
                    }
                  >
                    {item.paused ? <Play size={16} strokeWidth={1.9} /> : <Pause size={16} strokeWidth={1.9} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-fg">
                      {nameOf(item.fromId)} → {nameOf(item.toId)}
                    </p>
                    <p className="truncate text-xs text-fg-soft">
                      {fmt(item.amount)} · day {item.day} of each month
                      {item.paused ? " · paused" : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Run now"
                    onClick={() => runNow(item)}
                    className="rounded-full p-2 text-fg-soft active:bg-paper2"
                  >
                    <Zap size={16} strokeWidth={1.7} />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete schedule"
                    onClick={() => {
                      const snap = removeScheduled(item.id);
                      if (snap) {
                        playSfx("whoosh");
                        toast("Schedule removed", {
                          tone: "error",
                          action: { label: "Undo", run: () => restoreScheduled(snap) },
                        });
                      }
                    }}
                    className="rounded-full p-2 text-expense active:bg-paper2"
                  >
                    <Trash2 size={16} strokeWidth={1.7} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              playSfx("tick");
              setAdding(true);
            }}
            className="mt-4 w-full rounded-pill bg-ink py-4 text-[15px] font-semibold text-white active:scale-[0.99]"
          >
            New schedule
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-5">
          <button
            type="button"
            onClick={() => setPicker("from")}
            className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-left"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-soft">From</p>
              <p className="truncate text-[15px] font-semibold text-fg">{from ? from.name : "Choose account"}</p>
              {from && <p className="text-xs tabular-nums text-fg-soft">{bal(from)}</p>}
            </div>
          </button>
          <button
            type="button"
            onClick={() => setPicker("to")}
            className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-left"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-soft">To</p>
              <p className="truncate text-[15px] font-semibold text-fg">{to ? to.name : "Choose account"}</p>
              {to && <p className="text-xs tabular-nums text-fg-soft">{bal(to)}</p>}
            </div>
          </button>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-soft">Amount</p>
            <Keypad value={amountRaw} onChange={setAmountRaw} onConfirm={create} confirmDisabled={!(amount > 0)} confirmLabel="Add schedule" />
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-soft">Day of month — {day}</p>
            <Slider ariaLabel="Day of month" min={1} max={28} value={day} onChange={setDay} />
          </div>
          <button
            type="button"
            onClick={() => setAdding(false)}
            className="w-full rounded-pill border-[1.5px] border-line bg-surface py-3.5 text-sm font-semibold text-fg"
          >
            Cancel
          </button>
        </div>
      )}
      <AccountPicker
        open={picker !== null}
        title={picker === "from" ? "From account" : "To account"}
        onClose={() => setPicker(null)}
        selectedId={picker === "from" ? fromId : toId}
        excludeId={picker === "from" ? toId : fromId}
        onSelect={(a) => (picker === "from" ? setFromId(a.id) : setToId(a.id))}
      />
    </Sheet>
  );
}
