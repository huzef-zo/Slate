export interface CurrencyDef {
  code: string;
  symbol: string;
  decimals: number;
  name: string;
}

/** ETB is the default; every figure in the app re-prices live when this changes. */
export const CURRENCIES: CurrencyDef[] = [
  { code: "ETB", symbol: "Br", decimals: 2, name: "Ethiopian Birr" },
  { code: "USD", symbol: "$", decimals: 2, name: "US Dollar" },
  { code: "EUR", symbol: "€", decimals: 2, name: "Euro" },
  { code: "GBP", symbol: "£", decimals: 2, name: "British Pound" },
  { code: "KES", symbol: "KSh", decimals: 2, name: "Kenyan Shilling" },
  { code: "JPY", symbol: "¥", decimals: 0, name: "Japanese Yen" },
];

export function currencyOf(code: string): CurrencyDef {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function formatMoney(amount: number, code: string): string {
  const c = currencyOf(code);
  const n = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: c.decimals,
    maximumFractionDigits: c.decimals,
  }).format(amount);
  return c.symbol.length === 1 ? `${c.symbol}${n}` : `${c.symbol} ${n}`;
}

/** Formats a raw keypad string ("1234.5") with grouping, preserving decimals as typed. */
export function formatTyped(raw: string, code: string): string {
  const c = currencyOf(code);
  const [int, dec] = raw.split(".");
  const grouped = new Intl.NumberFormat("en-US").format(int === "" ? 0 : Number(int));
  const num = dec !== undefined ? `${grouped}.${dec}` : grouped;
  return c.symbol.length === 1 ? `${c.symbol}${num}` : `${c.symbol} ${num}`;
}

export function compactMoney(amount: number, code: string): string {
  const c = currencyOf(code);
  const n = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(amount);
  return c.symbol.length === 1 ? `${c.symbol}${n}` : `${c.symbol} ${n}`;
}
