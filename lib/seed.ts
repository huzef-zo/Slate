import { DEFAULT_CATEGORIES } from "./categories";
import { txEffects } from "./derive";
import { toISODate } from "./dates";
import type { Account, Card, Scheduled, Settings, SlateData, Tx } from "./types";

/** Seed targets (displayed live balances) in ETB. */
const TARGET_CASH = 2400;
const TARGET_BANK = 110000;
const TARGET_SAVINGS = 5750;

function at(daysAgo: number, hour: number, minute: number): { date: string; createdAt: number } {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute, 0, 0);
  return { date: toISODate(d), createdAt: d.getTime() };
}

function seedTransactions(): Tx[] {
  const t: Array<Omit<Tx, "id">> = [
    { type: "income", amount: 25000, categoryId: "salary", toId: "acc-bank", note: "Monthly salary", ...at(0, 8, 12) },
    { type: "expense", amount: 385.5, categoryId: "food", fromId: "acc-cash", note: "Lunch · Habesha restaurant", ...at(0, 12, 40) },
    { type: "transfer", amount: 3000, fromId: "acc-bank", toId: "acc-save", note: "Monthly saving", ...at(0, 18, 5) },
    { type: "expense", amount: 600, categoryId: "phone", fromId: "acc-bank", note: "Airtime top-up", ...at(1, 10, 15) },
    { type: "expense", amount: 1200, categoryId: "entertainment", fromId: "acc-cash", note: "Cinema with friends", ...at(1, 19, 30) },
    { type: "expense", amount: 2150.75, categoryId: "shopping", fromId: "acc-bank", note: "Groceries", ...at(1, 16, 45) },
    { type: "expense", amount: 120, categoryId: "coffee", fromId: "acc-cash", note: "Macchiato", ...at(1, 9, 20) },
    { type: "expense", amount: 75, categoryId: "transport", fromId: "acc-cash", note: "Minibus fare", ...at(1, 8, 5) },
    { type: "income", amount: 500, categoryId: "allowance", toId: "acc-cash", note: "From family", ...at(1, 13, 0) },
    { type: "expense", amount: 95.5, categoryId: "snacks", fromId: "acc-cash", note: "Popcorn & juice", ...at(1, 21, 10) },
  ];
  return t.map((tx, i) => ({ ...tx, id: `seed-tx-${i + 1}` }));
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Live (derived) balance must equal the target: opening = target − net(seed txs). */
function openingFor(id: string, target: number, txs: Tx[]): number {
  let net = 0;
  for (const tx of txs) {
    for (const e of txEffects(tx)) if (e.accountId === id) net += e.delta;
  }
  return round2(target - net);
}

const SEED_SETTINGS: Settings = {
  currency: "ETB",
  accent: "#0B0C10",
  appName: "Slate",
  dark: false,
  sound: true,
  motion: 70,
  faceId: false,
  notifications: true,
};

function seedCards(): Card[] {
  const cards: Card[] = [
    {
      id: "card-everyday",
      name: "Everyday",
      label: "Platinum physical",
      tier: "platinum",
      kind: "Physical",
      last4: "8842",
      pan: "5326 1887 4502 8842",
      exp: "09/29",
      cvv: "831",
      pin: "4926",
      limit: 25000,
      spent: 16202.5,
      frozen: false,
      showDetails: false,
      cats: [
        { icon: "UtensilsCrossed", label: "Food", amt: 5240 },
        { icon: "Bus", label: "Transportation", amt: 3120.5 },
        { icon: "ShoppingCart", label: "Shopping", amt: 4385 },
        { icon: "Coffee", label: "Coffee", amt: 1290 },
        { icon: "Gamepad2", label: "Entertainment", amt: 2167 },
      ],
      settings: { contactless: true, online: true, atm: true, alerts: true },
    },
    {
      id: "card-online",
      name: "Online virtual",
      label: "Silver virtual",
      tier: "silver",
      kind: "Virtual",
      last4: "2041",
      pan: "5326 3391 7708 2041",
      exp: "11/28",
      cvv: "526",
      pin: "8013",
      limit: 7500,
      spent: 3314.2,
      frozen: false,
      showDetails: false,
      cats: [
        { icon: "Monitor", label: "Electronics", amt: 1250.7 },
        { icon: "Gamepad2", label: "Entertainment", amt: 1199 },
        { icon: "Smartphone", label: "Phone", amt: 864.5 },
      ],
      settings: { contactless: false, online: true, atm: false, alerts: true },
    },
    {
      id: "card-travel",
      name: "Travel",
      label: "Gold physical",
      tier: "gold",
      kind: "Physical",
      last4: "6673",
      pan: "5326 9045 1138 6673",
      exp: "03/30",
      cvv: "294",
      pin: "3718",
      limit: 40000,
      spent: 8042.15,
      frozen: false,
      showDetails: false,
      cats: [
        { icon: "Plane", label: "Travel", amt: 5120 },
        { icon: "Bus", label: "Transportation", amt: 1875 },
        { icon: "UtensilsCrossed", label: "Food", amt: 1047.15 },
      ],
      settings: { contactless: true, online: true, atm: false, alerts: true },
    },
  ];
  // Invariant: per-card category spending sums exactly to spent.
  for (const c of cards) {
    const sum = c.cats.reduce((s, x) => s + x.amt, 0);
    if (Math.round(sum * 100) !== Math.round(c.spent * 100)) {
      throw new Error(`Seed mismatch on card ${c.name}: cats sum ${sum} ≠ spent ${c.spent}`);
    }
  }
  return cards;
}

export function makeSeed(): SlateData {
  const transactions = seedTransactions();
  const accounts: Account[] = [
    { id: "acc-cash", name: "Cash", kind: "cash", balance: openingFor("acc-cash", TARGET_CASH, transactions) },
    { id: "acc-bank", name: "Bank", kind: "bank", balance: openingFor("acc-bank", TARGET_BANK, transactions), last4: "9921" },
    { id: "acc-save", name: "Savings pot", kind: "savings", balance: openingFor("acc-save", TARGET_SAVINGS, transactions) },
  ];
  const scheduled: Scheduled[] = [
    { id: "sch-1", fromId: "acc-bank", toId: "acc-save", amount: 2000, day: 5, note: "Auto-save", paused: false },
    { id: "sch-2", fromId: "acc-cash", toId: "acc-bank", amount: 500, day: 1, note: "Cash deposit", paused: true },
  ];
  return {
    accounts,
    cards: seedCards(),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions,
    budgets: [
      { categoryId: "food", amount: 2000 },
      { categoryId: "transport", amount: 1000 },
      { categoryId: "shopping", amount: 3000 },
      { categoryId: "entertainment", amount: 1500 },
      { categoryId: "coffee", amount: 500 },
    ],
    scheduled,
    settings: { ...SEED_SETTINGS },
  };
}
