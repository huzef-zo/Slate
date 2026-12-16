import { create } from "zustand";
import { persist } from "zustand/middleware";
import { makeSeed } from "./seed";
import { accountInUse, effectiveBalance } from "./derive";
import { uid } from "./id";
import type {
  Account,
  Card,
  CardSettings,
  Category,
  Scheduled,
  Settings,
  SlateData,
  Tx,
  TxInput,
  TxPatch,
} from "./types";

export interface SlateStore extends SlateData {
  // transactions
  addTx: (input: TxInput) => Tx;
  editTx: (id: string, patch: TxPatch) => void;
  deleteTx: (id: string) => Tx | undefined;
  restoreTx: (tx: Tx) => void;
  transfer: (input: Omit<TxInput, "type">) => { ok: true; tx: Tx } | { ok: false; error: string };
  // accounts
  addAccount: (input: Omit<Account, "id">) => Account;
  updateAccount: (id: string, patch: Partial<Account>) => void;
  deleteAccount: (id: string) => { ok: true; snapshot: Account } | { ok: false; error: string };
  restoreAccount: (account: Account) => void;
  // categories
  addCategory: (input: Omit<Category, "id" | "custom">) => Category;
  renameCategory: (id: string, label: string) => void;
  deleteCategory: (id: string) => { ok: true; snapshot: Category } | { ok: false; error: string };
  restoreCategory: (category: Category) => void;
  // cards
  addCard: (input: Omit<Card, "id" | "spent" | "frozen" | "showDetails" | "cats">) => Card;
  updateCard: (id: string, patch: Partial<Card>) => void;
  deleteCard: (id: string) => Card | undefined;
  restoreCard: (card: Card, index: number) => void;
  reorderCards: (ids: string[]) => void;
  setLimit: (id: string, limit: number) => void;
  toggleFreeze: (id: string) => void;
  setCardDetails: (id: string, show: boolean) => void;
  toggleCardSetting: (id: string, key: keyof CardSettings) => void;
  // budgets
  setBudget: (categoryId: string, amount: number | null) => void;
  // scheduled transfers
  addScheduled: (input: Omit<Scheduled, "id">) => Scheduled;
  updateScheduled: (id: string, patch: Partial<Scheduled>) => void;
  removeScheduled: (id: string) => Scheduled | undefined;
  restoreScheduled: (item: Scheduled) => void;
  // settings
  setCurrency: (code: string) => void;
  setAccent: (hex: string) => void;
  setAppName: (name: string) => void;
  setDark: (dark: boolean) => void;
  setSound: (sound: boolean) => void;
  setMotion: (level: number) => void;
  setFaceId: (on: boolean) => void;
  setNotifications: (on: boolean) => void;
  // nuclear option
  resetSeed: () => void;
}

export const useSlate = create<SlateStore>()(
  persist(
    (set, get) => ({
      ...makeSeed(),

      addTx: (input) => {
        const tx: Tx = { id: uid("tx"), createdAt: Date.now(), ...input };
        set((s) => ({ transactions: [tx, ...s.transactions] }));
        return tx;
      },

      editTx: (id, patch) =>
        set((s) => ({ transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),

      deleteTx: (id) => {
        const tx = get().transactions.find((t) => t.id === id);
        if (!tx) return undefined;
        set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) }));
        return tx;
      },

      restoreTx: (tx) =>
        set((s) => (s.transactions.some((t) => t.id === tx.id) ? s : { transactions: [tx, ...s.transactions] })),

      transfer: (input) => {
        const s = get();
        if (!(input.amount > 0)) return { ok: false, error: "Enter an amount above zero." };
        if (!input.fromId || !input.toId) return { ok: false, error: "Choose both accounts." };
        if (input.fromId === input.toId) return { ok: false, error: "Accounts must be different." };
        const src = effectiveBalance(s, input.fromId);
        if (input.amount > src + 1e-9) return { ok: false, error: "Insufficient funds in the source account." };
        const tx: Tx = { id: uid("tx"), type: "transfer", createdAt: Date.now(), ...input };
        set((st) => ({ transactions: [tx, ...st.transactions] }));
        return { ok: true, tx };
      },

      addAccount: (input) => {
        const account: Account = { id: uid("acc"), ...input };
        set((s) => ({ accounts: [...s.accounts, account] }));
        return account;
      },

      updateAccount: (id, patch) =>
        set((s) => ({ accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),

      deleteAccount: (id) => {
        const s = get();
        const used = accountInUse(s, id);
        if (used > 0) return { ok: false, error: `Used by ${used} transaction${used === 1 ? "" : "s"}.` };
        const snapshot = s.accounts.find((a) => a.id === id);
        if (!snapshot) return { ok: false, error: "Account not found." };
        set((st) => ({
          accounts: st.accounts.filter((a) => a.id !== id),
          scheduled: st.scheduled.filter((sc) => sc.fromId !== id && sc.toId !== id),
        }));
        return { ok: true, snapshot };
      },

      restoreAccount: (account) => set((s) => ({ accounts: [...s.accounts, account] })),

      addCategory: (input) => {
        const category: Category = { id: uid("cat"), custom: true, ...input };
        set((s) => ({ categories: [...s.categories, category] }));
        return category;
      },

      renameCategory: (id, label) =>
        set((s) => ({ categories: s.categories.map((c) => (c.id === id ? { ...c, label } : c)) })),

      deleteCategory: (id) => {
        const s = get();
        const used =
          s.transactions.filter((t) => t.categoryId === id).length +
          s.budgets.filter((b) => b.categoryId === id).length;
        if (used > 0) return { ok: false, error: `Used by ${used} record${used === 1 ? "" : "s"}.` };
        const snapshot = s.categories.find((c) => c.id === id);
        if (!snapshot) return { ok: false, error: "Category not found." };
        set((st) => ({ categories: st.categories.filter((c) => c.id !== id) }));
        return { ok: true, snapshot };
      },

      restoreCategory: (category) => set((s) => ({ categories: [...s.categories, category] })),

      addCard: (input) => {
        const card: Card = { ...input, id: uid("card"), spent: 0, frozen: false, showDetails: false, cats: [] };
        set((s) => ({ cards: [...s.cards, card] }));
        return card;
      },

      updateCard: (id, patch) =>
        set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

      deleteCard: (id) => {
        const card = get().cards.find((c) => c.id === id);
        if (!card) return undefined;
        set((s) => ({ cards: s.cards.filter((c) => c.id !== id) }));
        return card;
      },

      restoreCard: (card, index) =>
        set((s) => {
          if (s.cards.some((c) => c.id === card.id)) return s;
          const next = [...s.cards];
          next.splice(Math.min(Math.max(index, 0), next.length), 0, card);
          return { cards: next };
        }),

      reorderCards: (ids) =>
        set((s) => {
          const map = new Map(s.cards.map((c) => [c.id, c]));
          const ordered = ids.map((id) => map.get(id)).filter((c): c is Card => Boolean(c));
          if (ordered.length !== s.cards.length) {
            const missing = s.cards.filter((c) => !ids.includes(c.id));
            return { cards: [...ordered, ...missing] };
          }
          return { cards: ordered };
        }),

      setLimit: (id, limit) =>
        set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, limit } : c)) })),

      toggleFreeze: (id) =>
        set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, frozen: !c.frozen } : c)) })),

      setCardDetails: (id, show) =>
        set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, showDetails: show } : c)) })),

      toggleCardSetting: (id, key) =>
        set((s) => ({
          cards: s.cards.map((c) =>
            c.id === id ? { ...c, settings: { ...c.settings, [key]: !c.settings[key] } } : c
          ),
        })),

      setBudget: (categoryId, amount) =>
        set((s) =>
          amount && amount > 0
            ? {
                budgets: [...s.budgets.filter((b) => b.categoryId !== categoryId), { categoryId, amount }],
              }
            : { budgets: s.budgets.filter((b) => b.categoryId !== categoryId) }
        ),

      addScheduled: (input) => {
        const item: Scheduled = { id: uid("sch"), ...input };
        set((s) => ({ scheduled: [...s.scheduled, item] }));
        return item;
      },

      updateScheduled: (id, patch) =>
        set((s) => ({ scheduled: s.scheduled.map((sc) => (sc.id === id ? { ...sc, ...patch } : sc)) })),

      removeScheduled: (id) => {
        const item = get().scheduled.find((sc) => sc.id === id);
        if (!item) return undefined;
        set((s) => ({ scheduled: s.scheduled.filter((sc) => sc.id !== id) }));
        return item;
      },

      restoreScheduled: (item) =>
        set((s) => (s.scheduled.some((sc) => sc.id === item.id) ? s : { scheduled: [...s.scheduled, item] })),

      setCurrency: (currency) => set((s) => ({ settings: { ...s.settings, currency } })),
      setAccent: (accent) => set((s) => ({ settings: { ...s.settings, accent } })),
      setAppName: (appName) => set((s) => ({ settings: { ...s.settings, appName } })),
      setDark: (dark) => set((s) => ({ settings: { ...s.settings, dark } })),
      setSound: (sound) => set((s) => ({ settings: { ...s.settings, sound } })),
      setMotion: (motion) => set((s) => ({ settings: { ...s.settings, motion: Math.min(100, Math.max(0, Math.round(motion))) } })),
      setFaceId: (faceId) => set((s) => ({ settings: { ...s.settings, faceId } })),
      setNotifications: (notifications) => set((s) => ({ settings: { ...s.settings, notifications } })),

      resetSeed: () => {
        const seed = makeSeed();
        set({
          accounts: seed.accounts,
          cards: seed.cards,
          categories: seed.categories,
          transactions: seed.transactions,
          budgets: seed.budgets,
          scheduled: seed.scheduled,
          settings: seed.settings,
        });
      },
    }),
    {
      name: "slate-v2",
      version: 2,
      skipHydration: true,
      partialize: (s) => ({
        accounts: s.accounts,
        cards: s.cards,
        categories: s.categories,
        transactions: s.transactions,
        budgets: s.budgets,
        scheduled: s.scheduled,
        settings: s.settings,
      }),
      // Versioned migration: older persisted states are merged onto a fresh seed.
      migrate: (persisted, version) => {
        const seed = makeSeed();
        const p = (persisted ?? {}) as Partial<SlateData>;
        void version;
        return {
          accounts: p.accounts ?? seed.accounts,
          cards: p.cards ?? seed.cards,
          categories: p.categories ?? seed.categories,
          transactions: p.transactions ?? seed.transactions,
          budgets: p.budgets ?? seed.budgets,
          scheduled: p.scheduled ?? seed.scheduled,
          settings: { ...seed.settings, ...(p.settings ?? {}) },
        };
      },
    }
  )
);
