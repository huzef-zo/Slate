import { useCallback } from "react";
import { useSlate } from "./store";
import { formatMoney } from "./money";

/** Money formatter bound to the current currency — re-prices every figure live. */
export function useFmt(): (n: number) => string {
  const currency = useSlate((s) => s.settings.currency);
  return useCallback((n: number) => formatMoney(n, currency), [currency]);
}

export function useCurrencyCode(): string {
  return useSlate((s) => s.settings.currency);
}
