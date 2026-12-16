"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";
import { Plus } from "lucide-react";
import Screen from "@/components/shell/Screen";
import Sheet from "@/components/ui/Sheet";
import Keypad from "@/components/ui/Keypad";
import CategoryGrid from "@/components/add/CategoryGrid";
import { SlateIcon } from "@/components/ui/Icon";
import { CHART, chartHue } from "@/lib/categories";
import { lastMonths, monthKeyNow, monthName } from "@/lib/dates";
import { monthKeyOf } from "@/lib/derive";
import { useFmt } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";
import type { Category } from "@/lib/types";

export default function AnalyticsPage() {
  const transactions = useSlate((s) => s.transactions);
  const categories = useSlate((s) => s.categories);
  const budgets = useSlate((s) => s.budgets);
  const setBudget = useSlate((s) => s.setBudget);
  const fmt = useFmt();

  const thisMonth = monthKeyNow();

  const rows = useMemo(() => {
    const byCat = new Map<string, number>();
    for (const t of transactions) {
      if (t.type !== "expense" || !t.date.startsWith(thisMonth)) continue;
      if (!t.categoryId) continue;
      byCat.set(t.categoryId, (byCat.get(t.categoryId) ?? 0) + t.amount);
    }
    const total = [...byCat.values()].reduce((s, v) => s + v, 0);
    const list = [...byCat.entries()]
      .map(([id, amt]) => {
        const cat = categories.find((c) => c.id === id);
        return cat ? { cat, amt, pct: total > 0 ? (amt / total) * 100 : 0 } : null;
      })
      .filter((r): r is { cat: Category; amt: number; pct: number } => r !== null)
      .sort((a, b) => b.amt - a.amt);
    return { list, total };
  }, [transactions, categories, thisMonth]);

  const monthly = useMemo(() => {
    const buckets = lastMonths(6);
    return buckets.map((b) => {
      let income = 0;
      let expense = 0;
      for (const t of transactions) {
        if (monthKeyOf(t.date) !== b.key) continue;
        if (t.type === "income") income += t.amount;
        else if (t.type === "expense") expense += t.amount;
      }
      return { m: b.short, income: Math.round(income * 100) / 100, expense: Math.round(expense * 100) / 100 };
    });
  }, [transactions]);

  const income = monthly[monthly.length - 1]?.income ?? 0;

  // Budgets state
  const [budgetSheet, setBudgetSheet] = useState<{ cat: Category } | null>(null);
  const [pickCat, setPickCat] = useState(false);
  const [amountRaw, setAmountRaw] = useState("");

  const budgetRows = useMemo(() => {
    return budgets
      .map((b) => {
        const cat = categories.find((c) => c.id === b.categoryId);
        if (!cat) return null;
        const spent = rows.list.find((r) => r.cat.id === b.categoryId)?.amt ?? 0;
        return { cat, budget: b.amount, spent, pct: b.amount > 0 ? Math.min(100, (spent / b.amount) * 100) : 0, over: spent > b.amount };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
  }, [budgets, categories, rows]);

  const openBudget = (cat: Category) => {
    const existing = budgets.find((b) => b.categoryId === cat.id);
    setAmountRaw(existing ? String(existing.amount) : "");
    setBudgetSheet({ cat });
    setPickCat(false);
  };

  return (
    <Screen
      header={
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-white">Analytics</h1>
            <p className="mt-0.5 text-[13px] text-white/55">{monthName(thisMonth)}</p>
          </div>
        </div>
      }
    >
      {/* month summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-card border border-line bg-surface p-4">
          <p className="text-xs text-fg-soft">Income · this month</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-income">+{fmt(income)}</p>
        </div>
        <div className="rounded-card border border-line bg-surface p-4">
          <p className="text-xs text-fg-soft">Expenses · this month</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-expense">−{fmt(rows.total)}</p>
        </div>
      </div>

      {/* spending by category */}
      <section className="mt-5 rounded-card border border-line bg-surface p-5">
        <p className="text-sm font-semibold text-fg">Spending by category</p>
        {rows.list.length === 0 ? (
          <p className="py-8 text-center text-sm text-fg-soft">No expenses recorded this month yet.</p>
        ) : (
          <>
            <div className="relative mt-4 h-[190px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={rows.list.slice(0, 8).map((r) => ({ name: r.cat.label, value: r.amt, hue: r.cat.hue }))}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="66%"
                    outerRadius="94%"
                    paddingAngle={2.5}
                    stroke="none"
                    cornerRadius={4}
                  >
                    {rows.list.slice(0, 8).map((r) => (
                      <Cell key={r.cat.id} fill={chartHue(r.cat.hue)} />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutTip fmt={fmt} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-[10px] uppercase tracking-wide text-fg-soft">Total</p>
                <p className="text-lg font-semibold tabular-nums text-fg">{fmt(rows.total)}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2.5">
              {rows.list.map((r) => (
                <div key={r.cat.id} className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: chartHue(r.cat.hue) }} />
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-line text-fg">
                    <SlateIcon name={r.cat.icon} size={14} strokeWidth={1.5} />
                  </div>
                  <p className="min-w-0 flex-1 truncate text-sm text-fg">{r.cat.label}</p>
                  <p className="text-sm font-medium tabular-nums text-fg">{fmt(r.amt)}</p>
                  <p className="w-11 text-right text-xs tabular-nums text-fg-soft">{Math.round(r.pct)}%</p>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* monthly bars */}
      <section className="mt-4 rounded-card border border-line bg-surface p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-fg">Income vs expenses</p>
          <div className="flex items-center gap-3 text-[11px] text-fg-soft">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-income" /> Income
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-expense" /> Expenses
            </span>
          </div>
        </div>
        <div className="mt-3 h-[190px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} barGap={5} margin={{ top: 6, right: 4, bottom: 0, left: 4 }}>
              <CartesianGrid vertical={false} stroke="var(--c-line)" strokeDasharray="3 6" />
              <XAxis
                dataKey="m"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--c-soft)", fontSize: 11 }}
              />
              <YAxis hide domain={[0, "auto"]} />
              <Tooltip cursor={{ fill: "var(--c-paper2)" }} content={<BarTip fmt={fmt} />} />
              <Bar dataKey="income" fill={CHART[0]} radius={[5, 5, 5, 5]} barSize={11} />
              <Bar dataKey="expense" fill={CHART[5]} radius={[5, 5, 5, 5]} barSize={11} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* budgets */}
      <section className="mt-4 rounded-card border border-line bg-surface p-5">
        <p className="text-sm font-semibold text-fg">Budgets</p>
        <div className="mt-3 space-y-3">
          {budgetRows.length === 0 && (
            <p className="text-sm text-fg-soft">No budgets yet — add one per category.</p>
          )}
          {budgetRows.map((b) => (
            <button
              key={b.cat.id}
              type="button"
              onClick={() => openBudget(b.cat)}
              className="w-full text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-line text-fg">
                  <SlateIcon name={b.cat.icon} size={14} strokeWidth={1.5} />
                </div>
                <p className="min-w-0 flex-1 truncate text-sm text-fg">{b.cat.label}</p>
                <p className={"text-xs tabular-nums " + (b.over ? "font-semibold text-expense" : "text-fg-soft")}>
                  {b.over ? `over by ${fmt(b.spent - b.budget)}` : `${Math.round(b.pct)}%`}
                </p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-paper2">
                <div
                  className={"h-full rounded-pill " + (b.over ? "bg-expense" : "bg-accent")}
                  style={{ width: `${Math.max(3, b.pct)}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] tabular-nums text-fg-soft">
                {fmt(b.spent)} of {fmt(b.budget)}
              </p>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            playSfx("tick");
            setPickCat(true);
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-pill border-[1.5px] border-dashed border-line py-3 text-sm font-semibold text-fg-soft active:bg-paper2"
        >
          <Plus size={15} strokeWidth={2} /> Add budget
        </button>
      </section>

      {/* pick category for a new budget */}
      <Sheet open={pickCat} onClose={() => setPickCat(false)} title="Budget for which category?">
        <div className="mt-2">
          <CategoryGrid
            categories={categories.filter((c) => c.type === "expense")}
            onSelect={(id) => {
              const cat = categories.find((c) => c.id === id);
              if (cat) openBudget(cat);
            }}
          />
        </div>
      </Sheet>

      {/* budget editor */}
      <Sheet
        open={budgetSheet !== null}
        onClose={() => setBudgetSheet(null)}
        title={budgetSheet ? `${budgetSheet.cat.label} budget` : undefined}
      >
        {budgetSheet && (
          <div className="mt-2">
            <Keypad
              value={amountRaw}
              onChange={setAmountRaw}
              onConfirm={() => {
                const amount = parseFloat(amountRaw) || 0;
                if (amount <= 0) {
                  toast("Enter an amount above zero.", { tone: "error" });
                  return;
                }
                setBudget(budgetSheet.cat.id, amount);
                playSfx("success");
                toast(`Budget for ${budgetSheet.cat.label} saved`, { tone: "success" });
                setBudgetSheet(null);
              }}
              confirmLabel="Save budget"
            />
            {budgets.some((b) => b.categoryId === budgetSheet.cat.id) && (
              <button
                type="button"
                onClick={() => {
                  setBudget(budgetSheet.cat.id, null);
                  toast("Budget removed", { tone: "default" });
                  setBudgetSheet(null);
                }}
                className="mt-4 w-full rounded-pill border-[1.5px] border-expense/40 py-3.5 text-sm font-semibold text-expense"
              >
                Remove budget
              </button>
            )}
          </div>
        )}
      </Sheet>
    </Screen>
  );
}

interface TipItem {
  name?: string | number;
  value?: string | number;
  color?: string;
}

function DonutTip({ active, payload, fmt }: TooltipProps<number, string> & { fmt: (n: number) => string }) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0] as TipItem;
  const total = payload.reduce((s, item) => s + (Number(item.value) || 0), 0);
  const pct = total > 0 ? Math.round((Number(p.value) / total) * 100) : 0;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-fg">{p.name}</p>
      <p className="tabular-nums text-fg-soft">
        {fmt(Number(p.value))} · {pct}%
      </p>
    </div>
  );
}

function BarTip({ active, payload, label, fmt }: TooltipProps<number, string> & { fmt: (n: number) => string }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-fg">{label}</p>
      {payload.map((item) => (
        <p key={String(item.name)} className="flex items-center gap-1.5 tabular-nums text-fg-soft">
          <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
          {String(item.name)}: {fmt(Number(item.value))}
        </p>
      ))}
    </div>
  );
}
