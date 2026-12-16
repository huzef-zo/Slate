export type TxType = "expense" | "income" | "transfer";
export type AccountKind = "cash" | "bank" | "savings" | "card";
export type CardTier = "platinum" | "silver" | "gold";
export type CardKind = "Physical" | "Virtual";

export interface Category {
  id: string;
  label: string;
  icon: string;
  type: "expense" | "income";
  hue: number;
  custom?: boolean;
}

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  balance: number;
  last4?: string;
  tier?: CardTier;
  color?: string;
}

export interface CardSettings {
  contactless: boolean;
  online: boolean;
  atm: boolean;
  alerts: boolean;
}

export interface CardCat {
  icon: string;
  label: string;
  amt: number;
}

export interface Card {
  id: string;
  name: string;
  label: string;
  tier: CardTier;
  color?: string;
  kind: CardKind;
  last4: string;
  pan: string;
  exp: string;
  cvv: string;
  pin: string;
  limit: number;
  spent: number;
  frozen: boolean;
  showDetails: boolean;
  cats: CardCat[];
  settings: CardSettings;
}

export interface Tx {
  id: string;
  type: TxType;
  amount: number;
  categoryId?: string;
  fromId?: string;
  toId?: string;
  note?: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export interface Budget {
  categoryId: string;
  amount: number;
}

export interface Scheduled {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  day: number; // day of month, 1-28
  note?: string;
  paused: boolean;
}

export interface Settings {
  currency: string;
  accent: string;
  appName: string;
  dark: boolean;
  sound: boolean;
  motion: number; // 0-100
  faceId: boolean;
  notifications: boolean;
}

export interface SlateData {
  accounts: Account[];
  cards: Card[];
  categories: Category[];
  transactions: Tx[];
  budgets: Budget[];
  scheduled: Scheduled[];
  settings: Settings;
}

export type TxInput = Omit<Tx, "id" | "createdAt">;
export type TxPatch = Partial<Omit<Tx, "id" | "createdAt">>;

export interface ToastAction {
  label: string;
  run: () => void;
}
