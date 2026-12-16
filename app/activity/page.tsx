"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, Inbox, ListFilter, Search, Trash2, X } from "lucide-react";
import Screen from "@/components/shell/Screen";
import Sheet from "@/components/ui/Sheet";
import TxRow from "@/components/tx/TxRow";
import TxEditor from "@/components/add/TxEditor";
import { SlateIcon } from "@/components/ui/Icon";
import { dayLabel, monthKeyNow } from "@/lib/dates";
import { sortedTx } from "@/lib/derive";
import { useFmt } from "@/lib/hooks";
import { cn } from "@/lib/cn";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";
import type { Tx } from "@/lib/types";

type TypeFilter = "all" | "expense" | "income" | "transfer";
type Sort = "newest" | "largest";

const TYPE_CHIPS: Array<{ id: TypeFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "expense", label: "Expense" },
  { id: "income", label: "Income" },
  { id: "transfer", label: "Transfer" },
];

export default function ActivityPage() {
  const transactions = useSlate((s) => s.transactions);
  const categories = useSlate((s) => s.categories);
  const accounts = useSlate((s) => s.accounts);
  const deleteTx = useSlate((s) => s.deleteTx);
  const restoreTx = useSlate((s) => s.restoreTx);
  const fmt = useFmt();

  const [query, setQuery] = useState("");
  const [type, setType] = useState<TypeFilter>("all");
  const [category, setCategory] = useState<string | "all">("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [catSheet, setCatSheet] = useState(false);
  const [editing, setEditing] = useState<Tx | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = sortedTx(transactions);
    if (type !== "all") list = list.filter((t) => t.type === type);
    if (category !== "all") list = list.filter((t) => t.categoryId === category);
    if (q) {
      list = list.filter((t) => {
        const cat = categories.find((c) => c.id === t.categoryId)?.label ?? "";
        const from = accounts.find((a) => a.id === t.fromId)?.name ?? "";
        const to = accounts.find((a) => a.id === t.toId)?.name ?? "";
        return `${cat} ${t.note ?? ""} ${from} ${to}`.toLowerCase().includes(q);
      });
    }
    if (sort === "largest") list = [...list].sort((a, b) => b.amount - a.amount);
    return list;
  }, [transactions, categories, accounts, query, type, category, sort]);

  const groups = useMemo(() => {
    const map = new Map<string, Tx[]>();
    for (const tx of filtered) {
      const arr = map.get(tx.date) ?? [];
      arr.push(tx);
      map.set(tx.date, arr);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  const monthSpend = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "expense" && t.date.startsWith(monthKeyNow()))
        .reduce((s, t) => s + t.amount, 0),
    [transactions]
  );

  const remove = (tx: Tx) => {
    const removed = deleteTx(tx.id);
    if (removed) {
      playSfx("whoosh");
      toast("Transaction deleted", {
        tone: "error",
        action: { label: "Undo", run: () => restoreTx(removed) },
      });
    }
    setEditing(null);
  };

  return (
    <Screen
      header={
        <div>
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-white">Activity</h1>
            <p className="text-[13px] tabular-nums text-white/55">{transactions.length} records</p>
          </div>
          <div className="mt-3.5 flex items-center gap-2.5 rounded-pill bg-white/10 px-4 py-2.5">
            <Search size={15} strokeWidth={1.7} className="shrink-0 text-white/55" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes, categories, accounts"
              aria-label="Search transactions"
              className="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-white/55">
                <X size={14} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      }
    >
      {/* this month strip */}
      <div className="flex items-center justify-between rounded-card border border-line bg-surface px-4 py-3">
        <p className="text-xs text-fg-soft">Expenses this month</p>
        <p className="text-sm font-semibold tabular-nums text-fg">{fmt(monthSpend)}</p>
      </div>

      {/* filter chips */}
      <div className="mt-3 flex items-center gap-2">
        <div className="scroll-slate flex flex-1 gap-2 overflow-x-auto pb-0.5">
          {TYPE_CHIPS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                playSfx("tick");
                setType(c.id);
              }}
              className={
                "shrink-0 rounded-pill border-[1.5px] px-3.5 py-1.5 text-xs font-semibold transition-colors " +
                (type === c.id ? "border-transparent bg-accent text-accent-ink" : "border-line bg-surface text-fg-soft")
              }
            >
              {c.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            playSfx("tick");
            setCatSheet(true);
          }}
          aria-label="Filter by category"
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px]",
            category !== "all" ? "border-transparent bg-accent text-accent-ink" : "border-line bg-surface text-fg-soft"
          )}
        >
          <ListFilter size={15} strokeWidth={1.7} />
        </button>
        <button
          type="button"
          onClick={() => {
            playSfx("tick");
            setSort((s) => (s === "newest" ? "largest" : "newest"));
          }}
          aria-label="Toggle sort"
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-pill border-[1.5px] border-line bg-surface px-3 text-xs font-semibold text-fg-soft"
        >
          <ArrowUpDown size={13} strokeWidth={1.8} />
          {sort === "newest" ? "Newest" : "Largest"}
        </button>
      </div>

      {/* day groups */}
      <div className="mt-5 space-y-6">
        {groups.length === 0 && (
          <div className="rounded-card border border-dashed border-line bg-surface p-8 text-center">
            <Inbox size={26} strokeWidth={1.4} className="mx-auto text-fg-soft" />
            <p className="mt-2 text-sm text-fg-soft">No matching transactions.</p>
          </div>
        )}
        {groups.map(([date, list]) => (
          <div key={date}>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-fg-soft">{dayLabel(date)}</p>
            <div className="space-y-2.5">
              {list.map((tx) => (
                <TxRow key={tx.id} tx={tx} onClick={() => setEditing(tx)} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* category filter sheet */}
      <Sheet open={catSheet} onClose={() => setCatSheet(false)} title="Filter by category">
        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setCatSheet(false);
            }}
            className="flex w-full items-center justify-between rounded-card border border-line bg-surface p-3.5 text-left"
          >
            <span className="text-[15px] font-medium text-fg">All categories</span>
            {category === "all" && <span className="h-2 w-2 rounded-full bg-accent" />}
          </button>
          {categories
            .filter((c) => c.id !== "settings")
            .map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategory(c.id);
                  setCatSheet(false);
                }}
                className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-3 text-left"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-line text-fg">
                  <SlateIcon name={c.icon} size={15} strokeWidth={1.5} />
                </div>
                <span className="flex-1 truncate text-[15px] font-medium text-fg">{c.label}</span>
                <span className="text-[10px] font-semibold uppercase text-fg-soft">{c.type}</span>
                {category === c.id && <span className="h-2 w-2 rounded-full bg-accent" />}
              </button>
            ))}
        </div>
      </Sheet>

      {/* edit drawer */}
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="Edit transaction">
        <div className="mt-2">
          <TxEditor initial={editing ?? undefined} onDone={() => setEditing(null)} />
        </div>
        {editing && (
          <button
            type="button"
            onClick={() => remove(editing)}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-pill border-[1.5px] border-expense/40 py-3.5 text-sm font-semibold text-expense active:scale-[0.99]"
          >
            <Trash2 size={15} strokeWidth={1.8} />
            Delete transaction
          </button>
        )}
      </Sheet>
    </Screen>
  );
}
