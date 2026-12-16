"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Calendar, ChevronLeft, Pencil } from "lucide-react";
import CategoryGrid from "./CategoryGrid";
import TransferTiles, { AccountAvatar } from "./TransferTiles";
import AccountPicker from "./AccountPicker";
import CategoryManager from "./CategoryManager";
import Segmented from "@/components/ui/Segmented";
import Keypad from "@/components/ui/Keypad";
import { SlateIcon } from "@/components/ui/Icon";
import { effectiveBalance, txEffects } from "@/lib/derive";
import { todayISO } from "@/lib/dates";
import { useFmt } from "@/lib/hooks";
import { useMotionCfg } from "@/lib/motion";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";
import type { Account, Category, Tx, TxType } from "@/lib/types";

type Step = "pick" | "amount" | "details";

export interface TxEditorProps {
  /** When provided, edits this record instead of creating a new one. */
  initial?: Tx;
  /** Controlled tab (the /add header owns the segmented control). */
  tab?: TxType;
  onTabChange?: (tab: TxType) => void;
  /** Called after a successful save — closes the embedding sheet. */
  onDone?: () => void;
}

const TYPE_OPTIONS = [
  { id: "expense", label: "Expense", icon: ArrowUpRight, iconColor: "#F04E4E" },
  { id: "income", label: "Income", icon: ArrowDownLeft, iconColor: "#19C37D" },
  { id: "transfer", label: "Transfer", icon: ArrowLeftRight, iconColor: "#4D7CFE" },
];

/**
 * The Expense | Income | Transfer engine, video-styled:
 * category grid → amount keypad → note/date/account → save. Balances derive
 * from the transaction log, so edits reconcile automatically.
 */
export default function TxEditor({ initial, tab, onTabChange, onDone }: TxEditorProps) {
  const accounts = useSlate((s) => s.accounts);
  const categories = useSlate((s) => s.categories);
  const data = useSlate((s) => s);
  const addTx = useSlate((s) => s.addTx);
  const editTx = useSlate((s) => s.editTx);
  const deleteTx = useSlate((s) => s.deleteTx);
  const transfer = useSlate((s) => s.transfer);
  const fmt = useFmt();
  const cfg = useMotionCfg();

  const [innerTab, setInnerTab] = useState<TxType>(initial?.type ?? "expense");
  const activeTab = tab ?? innerTab;
  const [step, setStep] = useState<Step>("pick");
  const [catExpense, setCatExpense] = useState<string | undefined>(initial?.type === "expense" ? initial.categoryId : undefined);
  const [catIncome, setCatIncome] = useState<string | undefined>(initial?.type === "income" ? initial.categoryId : undefined);
  const [amountRaw, setAmountRaw] = useState(initial ? String(initial.amount) : "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [accountId, setAccountId] = useState<string | undefined>(initial?.fromId ?? initial?.toId);
  const [fromId, setFromId] = useState<string | undefined>(initial?.fromId);
  const [toId, setToId] = useState<string | undefined>(initial?.toId);
  const [picker, setPicker] = useState<null | "account" | "from" | "to">(null);
  const [managerOpen, setManagerOpen] = useState(false);

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setStep("pick");
    setAmountRaw("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Sensible defaults: bank for spending, savings as transfer target.
  useEffect(() => {
    if (initial) return;
    const bank = accounts.find((a) => a.kind === "bank");
    const savings = accounts.find((a) => a.kind === "savings");
    if (!accountId && accounts.length > 0) setAccountId(bank?.id ?? accounts[0].id);
    if (!fromId && accounts.length > 0) setFromId(bank?.id ?? accounts[0].id);
    if (!toId && accounts.length > 0) setToId(savings?.id ?? accounts.find((a) => a.id !== (fromId ?? bank?.id))?.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accounts]);

  const amount = parseFloat(amountRaw) || 0;
  const expenseCats = useMemo(() => categories.filter((c) => c.type === "expense"), [categories]);
  const incomeCats = useMemo(() => categories.filter((c) => c.type === "income"), [categories]);
  const activeCat: Category | undefined = useMemo(
    () => categories.find((c) => c.id === (activeTab === "expense" ? catExpense : catIncome)),
    [categories, activeTab, catExpense, catIncome]
  );
  const account: Account | undefined = accounts.find((a) => a.id === accountId);
  const from: Account | undefined = accounts.find((a) => a.id === fromId);
  const to: Account | undefined = accounts.find((a) => a.id === toId);

  /** Balance of an account with the editing record's effect removed. */
  const adjustedBalance = (id: string | undefined): number => {
    if (!id) return 0;
    let bal = effectiveBalance(data, id);
    if (initial) {
      for (const e of txEffects(initial)) if (e.accountId === id) bal -= e.delta;
    }
    return bal;
  };

  const setTab = (t: TxType) => {
    if (tab !== undefined) onTabChange?.(t);
    else setInnerTab(t);
  };

  const save = () => {
    const noteVal = note.trim() === "" ? undefined : note.trim();
    if (activeTab === "transfer") {
      if (!fromId || !toId || fromId === toId) {
        toast("Choose two different accounts.", { tone: "error" });
        return;
      }
      if (!(amount > 0)) {
        toast("Enter an amount above zero.", { tone: "error" });
        return;
      }
      if (amount > adjustedBalance(fromId) + 1e-9) {
        toast("Insufficient funds in the source account.", { tone: "error" });
        return;
      }
      if (initial) {
        editTx(initial.id, { type: "transfer", amount, fromId, toId, categoryId: undefined, note: noteVal, date });
        playSfx("success");
        toast("Transfer updated", { tone: "success" });
        onDone?.();
        return;
      }
      const res = transfer({ amount, fromId, toId, note: noteVal, date });
      if (!res.ok) {
        toast(res.error, { tone: "error" });
        return;
      }
      playSfx("success");
      toast(`Transferred ${fmt(amount)}`, {
        tone: "success",
        action: { label: "Undo", run: () => void deleteTx(res.tx.id) },
      });
      resetAfterSave();
      return;
    }

    if (!accountId) {
      toast("Choose an account first.", { tone: "error" });
      return;
    }
    if (!(amount > 0)) {
      toast("Enter an amount above zero.", { tone: "error" });
      return;
    }
    const categoryId = activeTab === "expense" ? catExpense : catIncome;
    if (initial) {
      editTx(initial.id, {
        type: activeTab,
        amount,
        categoryId,
        fromId: activeTab === "expense" ? accountId : undefined,
        toId: activeTab === "income" ? accountId : undefined,
        note: noteVal,
        date,
      });
      playSfx("success");
      toast("Transaction updated", { tone: "success" });
      onDone?.();
      return;
    }
    const tx = addTx({
      type: activeTab,
      amount,
      categoryId,
      fromId: activeTab === "expense" ? accountId : undefined,
      toId: activeTab === "income" ? accountId : undefined,
      note: noteVal,
      date,
    });
    playSfx("success");
    toast(
      activeTab === "expense" ? `Spent ${fmt(amount)} on ${activeCat?.label ?? "a category"}` : `Added ${fmt(amount)} income`,
      { tone: "success", action: { label: "Undo", run: () => void deleteTx(tx.id) } }
    );
    resetAfterSave();
  };

  const resetAfterSave = () => {
    setStep("pick");
    setAmountRaw("");
    setNote("");
    setDate(todayISO());
  };

  const chipLabel = (): { icon: string; label: string } | null => {
    if (activeTab === "transfer") {
      return { icon: "ArrowLeftRight", label: `${from?.name ?? "From"} → ${to?.name ?? "To"}` };
    }
    if (!activeCat) return null;
    return { icon: activeCat.icon, label: activeCat.label };
  };

  const amountOk = activeTab === "transfer" ? amount > 0 && fromId && toId && fromId !== toId && amount <= adjustedBalance(fromId) + 1e-9 : amount > 0;

  return (
    <div className="pt-1">
      {tab === undefined && (
        <div className="mb-5">
          <Segmented
            tone="paper"
            ariaLabel="Transaction type"
            options={TYPE_OPTIONS}
            value={activeTab}
            onChange={(id) => setTab(id as TxType)}
          />
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={cfg.segment}
        >
          {step === "pick" && (
            <div>
              {activeTab === "transfer" ? (
                <div>
                  <TransferTiles from={from} to={to} onPick={(w) => setPicker(w === "from" ? "from" : "to")} />
                  {fromId === toId && fromId !== undefined && (
                    <p className="mt-3 text-center text-xs font-medium text-expense">Choose two different accounts.</p>
                  )}
                  <button
                    type="button"
                    disabled={!fromId || !toId || fromId === toId}
                    onClick={() => {
                      playSfx("tick");
                      setStep("amount");
                    }}
                    className="mt-5 w-full rounded-pill bg-ink py-4 text-[15px] font-semibold text-white disabled:opacity-35"
                  >
                    Continue
                  </button>
                </div>
              ) : (
                <CategoryGrid
                  categories={activeTab === "expense" ? expenseCats : incomeCats}
                  selected={activeTab === "expense" ? catExpense : catIncome}
                  onSelect={(id) => {
                    if (activeTab === "expense") setCatExpense(id);
                    else setCatIncome(id);
                    setStep("amount");
                  }}
                  onSettings={() => setManagerOpen(true)}
                />
              )}
            </div>
          )}

          {step === "amount" && (
            <div>
              <StepHeader onBack={() => setStep("pick")} chip={chipLabel()} />
              <Keypad
                value={amountRaw}
                onChange={setAmountRaw}
                confirmDisabled={!amountOk}
                confirmLabel="Continue"
                onConfirm={() => {
                  playSfx("tick");
                  setStep("details");
                }}
                hint={
                  activeTab === "transfer" && fromId ? (
                    amount > adjustedBalance(fromId) + 1e-9 ? (
                      <span className="font-medium text-expense">Exceeds available {fmt(adjustedBalance(fromId))}</span>
                    ) : (
                      `Available ${fmt(adjustedBalance(fromId))}`
                    )
                  ) : undefined
                }
              />
            </div>
          )}

          {step === "details" && (
            <div>
              <StepHeader onBack={() => setStep("amount")} chip={chipLabel()} />
              <div className="rounded-card border border-line bg-surface p-4">
                <label className="text-xs font-semibold uppercase tracking-wide text-fg-soft" htmlFor="tx-note">
                  Note
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <Pencil size={15} strokeWidth={1.6} className="shrink-0 text-fg-soft" />
                  <input
                    id="tx-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional note"
                    maxLength={80}
                    className="w-full bg-transparent text-sm text-fg placeholder:text-fg-soft/60 focus:outline-none"
                  />
                </div>
                <div className="my-3 h-px bg-line" />
                <label className="text-xs font-semibold uppercase tracking-wide text-fg-soft" htmlFor="tx-date">
                  Date
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <Calendar size={15} strokeWidth={1.6} className="shrink-0 text-fg-soft" />
                  <input
                    id="tx-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-transparent text-sm text-fg focus:outline-none"
                  />
                </div>
              </div>

              {activeTab === "transfer" ? (
                <div className="mt-3 space-y-2">
                  <AccountRow label="From" account={from} onClick={() => setPicker("from")} />
                  <AccountRow label="To" account={to} onClick={() => setPicker("to")} />
                </div>
              ) : (
                <div className="mt-3">
                  <AccountRow
                    label={activeTab === "expense" ? "Pay from" : "Deposit to"}
                    account={account}
                    onClick={() => setPicker("account")}
                  />
                </div>
              )}

              <button
                type="button"
                disabled={!amountOk || (activeTab !== "transfer" && !accountId)}
                onClick={save}
                className="mt-5 w-full rounded-pill bg-ink py-4 text-[15px] font-semibold text-white disabled:opacity-35"
              >
                {initial
                  ? "Save changes"
                  : activeTab === "expense"
                    ? "Save expense"
                    : activeTab === "income"
                      ? "Add income"
                      : "Transfer now"}
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AccountPicker
        open={picker !== null}
        title={picker === "account" ? "Choose account" : picker === "from" ? "Transfer from" : "Transfer to"}
        onClose={() => setPicker(null)}
        selectedId={picker === "to" ? toId : picker === "from" ? fromId : accountId}
        excludeId={picker === "to" ? fromId : picker === "from" ? toId : undefined}
        onSelect={(a) => {
          if (picker === "account") setAccountId(a.id);
          else if (picker === "from") setFromId(a.id);
          else setToId(a.id);
        }}
      />
      <CategoryManager open={managerOpen} type="income" onClose={() => setManagerOpen(false)} />
    </div>
  );
}

function StepHeader({ onBack, chip }: { onBack: () => void; chip: { icon: string; label: string } | null }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <button
        type="button"
        aria-label="Back"
        onClick={onBack}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-line bg-surface text-fg active:bg-paper2"
      >
        <ChevronLeft size={16} strokeWidth={2} />
      </button>
      {chip && (
        <div className="flex min-w-0 items-center gap-2.5 rounded-pill border border-line bg-surface py-1.5 pl-2 pr-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-paper2 text-fg">
            <SlateIcon name={chip.icon} size={14} strokeWidth={1.7} />
          </div>
          <span className="truncate text-sm font-medium text-fg">{chip.label}</span>
        </div>
      )}
    </div>
  );
}

function AccountRow({ label, account, onClick }: { label: string; account: Account | undefined; onClick: () => void }) {
  const fmt = useFmt();
  const data = useSlate((s) => s);
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-left"
    >
      {account ? (
        <AccountAvatar account={account} />
      ) : (
        <div className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-dashed border-line text-fg-soft">
          <SlateIcon name="Plus" size={16} strokeWidth={1.6} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-soft">{label}</p>
        <p className="truncate text-[15px] font-semibold text-fg">
          {account ? account.name + (account.last4 ? ` ···· ${account.last4}` : "") : "Choose account"}
        </p>
      </div>
      {account && (
        <p className="shrink-0 text-xs tabular-nums text-fg-soft">{fmt(effectiveBalance(data, account.id))}</p>
      )}
    </button>
  );
}
