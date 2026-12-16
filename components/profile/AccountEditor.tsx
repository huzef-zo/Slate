"use client";

import { useEffect, useState } from "react";
import Sheet from "@/components/ui/Sheet";
import Segmented from "@/components/ui/Segmented";
import Keypad from "@/components/ui/Keypad";
import { SlateIcon } from "@/components/ui/Icon";
import { KIND_ICONS } from "@/components/add/TransferTiles";
import { cn } from "@/lib/cn";
import { accountInUse } from "@/lib/derive";
import { useFmt } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";
import type { Account, AccountKind } from "@/lib/types";

const KINDS: AccountKind[] = ["cash", "bank", "savings", "card"];

export interface AccountEditorProps {
  /** undefined → create; account → edit */
  account: Account | undefined;
  open: boolean;
  onClose: () => void;
}

/** Accounts manager — create/edit with opening balance (balances stay derived), guarded delete with undo. */
export default function AccountEditor({ account, open, onClose }: AccountEditorProps) {
  const addAccount = useSlate((s) => s.addAccount);
  const updateAccount = useSlate((s) => s.updateAccount);
  const deleteAccount = useSlate((s) => s.deleteAccount);
  const restoreAccount = useSlate((s) => s.restoreAccount);
  const data = useSlate((s) => s);
  const fmt = useFmt();

  const [name, setName] = useState("");
  const [kind, setKind] = useState<AccountKind>("cash");
  const [balanceRaw, setBalanceRaw] = useState("");
  const [last4, setLast4] = useState("");

  useEffect(() => {
    if (account) {
      setName(account.name);
      setKind(account.kind);
      setBalanceRaw(String(account.balance));
      setLast4(account.last4 ?? "");
    } else {
      setName("");
      setKind("cash");
      setBalanceRaw("");
      setLast4("");
    }
  }, [account, open]);

  const balance = parseFloat(balanceRaw) || 0;
  const valid = name.trim().length > 0;

  const submit = () => {
    if (account) {
      updateAccount(account.id, {
        name: name.trim(),
        kind,
        balance,
        last4: kind === "bank" && /^\d{4}$/.test(last4) ? last4 : undefined,
      });
      toast(`${name.trim()} updated`, { tone: "success" });
    } else {
      addAccount({
        name: name.trim(),
        kind,
        balance,
        last4: kind === "bank" && /^\d{4}$/.test(last4) ? last4 : undefined,
      });
      playSfx("success");
      toast(`${name.trim()} account added`, { tone: "success" });
    }
    onClose();
  };

  const remove = () => {
    if (!account) return;
    const used = accountInUse(data, account.id);
    if (used > 0) {
      toast(`In use by ${used} transaction${used === 1 ? "" : "s"} — delete those first.`, { tone: "error" });
      return;
    }
    const res = deleteAccount(account.id);
    if (res.ok) {
      playSfx("whoosh");
      toast(`${account.name} deleted`, {
        tone: "error",
        action: { label: "Undo", run: () => restoreAccount(res.snapshot) },
      });
      onClose();
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={account ? "Edit account" : "New account"}>
      <div className="mt-3 space-y-5">
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-fg-soft">Name</p>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Cash, Bank, Savings…"
            maxLength={24}
            className="w-full rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3 text-sm text-fg placeholder:text-fg-soft/60 focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-fg-soft">Kind</p>
          <div className="grid grid-cols-4 gap-2">
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  playSfx("tick");
                  setKind(k);
                }}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-2xl border-[1.5px] px-1 py-3 transition-colors",
                  kind === k ? "border-accent bg-surface" : "border-line bg-surface"
                )}
              >
                <SlateIcon name={KIND_ICONS[k]} size={20} strokeWidth={kind === k ? 1.9 : 1.5} />
                <span className="text-[11px] font-medium capitalize text-fg-soft">{k}</span>
              </button>
            ))}
          </div>
        </div>
        {kind === "bank" && (
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-fg-soft">Last 4 digits (optional)</p>
            <input
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="9921"
              inputMode="numeric"
              className="w-32 rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3 text-sm tabular-nums text-fg placeholder:text-fg-soft/60 focus:border-accent focus:outline-none"
            />
          </div>
        )}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-soft">Opening balance</p>
          <Keypad
            value={balanceRaw}
            onChange={setBalanceRaw}
            onConfirm={submit}
            confirmDisabled={!valid}
            confirmLabel={account ? "Save account" : "Add account"}
            hint={account ? "This is the opening balance — the live balance also includes all its transactions." : undefined}
          />
        </div>
        {account && (
          <button
            type="button"
            onClick={remove}
            className="w-full rounded-pill border-[1.5px] border-expense/40 py-3.5 text-sm font-semibold text-expense active:scale-[0.99]"
          >
            Delete account
          </button>
        )}
      </div>
    </Sheet>
  );
}
