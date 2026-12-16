import type { SlateData, Tx } from "./types";

/**
 * Pure derivation helpers — the transaction log is the single source of truth.
 * An account's live balance = its opening balance + the effect of every record.
 * expense → fromId  ·  income → toId  ·  transfer → both.
 */
export function txEffects(tx: Tx): Array<{ accountId: string; delta: number }> {
  if (tx.type === "expense") {
    return tx.fromId ? [{ accountId: tx.fromId, delta: -tx.amount }] : [];
  }
  if (tx.type === "income") {
    return tx.toId ? [{ accountId: tx.toId, delta: tx.amount }] : [];
  }
  const out: Array<{ accountId: string; delta: number }> = [];
  if (tx.fromId) out.push({ accountId: tx.fromId, delta: -tx.amount });
  if (tx.toId) out.push({ accountId: tx.toId, delta: tx.amount });
  return out;
}

export function effectiveBalance(data: SlateData, accountId: string): number {
  const acc = data.accounts.find((a) => a.id === accountId);
  if (!acc) return 0;
  let bal = acc.balance;
  for (const tx of data.transactions) {
    for (const e of txEffects(tx)) {
      if (e.accountId === accountId) bal += e.delta;
    }
  }
  return bal;
}

export function totalBalance(data: SlateData): number {
  return data.accounts.reduce((sum, a) => sum + effectiveBalance(data, a.id), 0);
}

export function accountInUse(data: SlateData, accountId: string): number {
  return data.transactions.filter((t) => t.fromId === accountId || t.toId === accountId).length;
}

export function sortedTx(txs: Tx[]): Tx[] {
  return [...txs].sort((a, b) => b.createdAt - a.createdAt);
}

export function monthKeyOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}
