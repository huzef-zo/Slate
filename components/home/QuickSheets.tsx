"use client";

import { useState } from "react";
import { Minus, Plus, Share2 } from "lucide-react";
import Sheet from "@/components/ui/Sheet";
import Keypad from "@/components/ui/Keypad";
import AccountPicker from "@/components/add/AccountPicker";
import { AccountAvatar } from "@/components/add/TransferTiles";
import { qrMatrix } from "@/lib/qr";
import { effectiveBalance } from "@/lib/derive";
import { useFmt } from "@/lib/hooks";
import { copyText } from "@/lib/clipboard";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";

/* ————————————————————— To bank (real transfer) ————————————————————— */

export function ToBankSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const accounts = useSlate((s) => s.accounts);
  const data = useSlate((s) => s);
  const transfer = useSlate((s) => s.transfer);
  const deleteTx = useSlate((s) => s.deleteTx);
  const fmt = useFmt();

  const [fromId, setFromId] = useState<string | undefined>(undefined);
  const [amountRaw, setAmountRaw] = useState("");
  const [picking, setPicking] = useState(false);

  const bank = accounts.find((a) => a.kind === "bank");
  const from = accounts.find((a) => a.id === fromId);
  const amount = parseFloat(amountRaw) || 0;

  const send = () => {
    if (!bank || !fromId) return;
    const res = transfer({ amount, fromId, toId: bank.id, note: "To bank", date: new Date().toISOString().slice(0, 10) });
    if (!res.ok) {
      toast(res.error, { tone: "error" });
      return;
    }
    playSfx("success");
    toast(`Sent ${fmt(amount)} to ${bank.name}`, {
      tone: "success",
      action: { label: "Undo", run: () => void deleteTx(res.tx.id) },
    });
    setAmountRaw("");
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="To bank" subtitle={bank ? `Move money into ${bank.name}` : undefined}>
      {!bank ? (
        <p className="mt-4 rounded-card border border-dashed border-line bg-surface p-6 text-center text-sm text-fg-soft">
          Add a bank account first — Profile → Accounts.
        </p>
      ) : (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-left"
          >
            {from ? <AccountAvatar account={from} /> : <div className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-dashed border-line text-fg-soft"><Plus size={16} /></div>}
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-soft">From</p>
              <p className="truncate text-[15px] font-semibold text-fg">{from ? from.name : "Choose account"}</p>
            </div>
            {from && <p className="shrink-0 text-xs tabular-nums text-fg-soft">{fmt(effectiveBalance(data, from.id))}</p>}
          </button>
          <div className="mt-4">
            <Keypad
              value={amountRaw}
              onChange={setAmountRaw}
              onConfirm={send}
              confirmDisabled={!fromId || amount <= 0}
              confirmLabel={`Send to ${bank.name}`}
              hint={fromId ? `Available ${fmt(effectiveBalance(data, fromId))}` : undefined}
            />
          </div>
        </div>
      )}
      <AccountPicker open={picking} title="Send from" onClose={() => setPicking(false)} onSelect={(a) => setFromId(a.id)} selectedId={fromId} excludeId={bank?.id} />
    </Sheet>
  );
}

/* ————————————————————— Pay by QR (demo code) ————————————————————— */

export function QrSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const appName = useSlate((s) => s.settings.appName);
  const fmt = useFmt();
  const [amountRaw, setAmountRaw] = useState("");
  const amount = parseFloat(amountRaw) || 0;
  const matrix = qrMatrix(`${appName}:${amount || 0}`, 21);
  const cell = 100 / 21;

  const code = (
    <svg viewBox="0 0 100 100" className="mx-auto h-44 w-44 rounded-card border border-line bg-surface p-2" shapeRendering="crispEdges" role="img" aria-label="Payment QR code">
      <rect width="100" height="100" fill="var(--c-surface)" />
      {matrix.map((row, r) =>
        row.map((on, c) => (on ? <rect key={`${r}-${c}`} x={c * cell} y={r * cell} width={cell} height={cell} fill="var(--c-fg)" /> : null))
      )}
    </svg>
  );

  return (
    <Sheet open={open} onClose={onClose} title="Pay by QR" subtitle="People scan your code to pay you">
      <div className="mt-3">
        <Keypad
          value={amountRaw}
          onChange={setAmountRaw}
          onConfirm={() => {
            playSfx("success");
            toast(`Payment code for ${fmt(amount)} is showing`, { tone: "success" });
          }}
          confirmLabel="Show my code"
          banner={amount > 0 ? <p className="mt-1 text-xs text-fg-soft">Request {fmt(amount)}</p> : undefined}
        />
        <div className="mt-5">{code}</div>
        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={async () => {
              const ok = await copyText(`${appName} pay request: ${amount > 0 ? fmt(amount) : "any amount"}`);
              toast(ok ? "Payment request copied" : "Copy failed", { tone: ok ? "success" : "error" });
            }}
            className="flex-1 rounded-pill border-[1.5px] border-line bg-surface py-3.5 text-sm font-semibold text-fg active:scale-[0.99]"
          >
            Copy request
          </button>
          <button
            type="button"
            onClick={async () => {
              const text = `${appName} pay request: ${amount > 0 ? fmt(amount) : "any amount"}`;
              if (navigator.share) {
                try {
                  await navigator.share({ title: appName, text });
                  return;
                } catch {
                  return;
                }
              }
              const ok = await copyText(text);
              toast(ok ? "Request copied — sharing unavailable" : "Copy failed", { tone: ok ? "success" : "error" });
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-pill bg-ink py-3.5 text-sm font-semibold text-white active:scale-[0.99]"
          >
            <Share2 size={15} strokeWidth={2} /> Share
          </button>
        </div>
        <p className="mt-3 text-center text-[11px] text-fg-soft">Demo code — not a live payment network.</p>
      </div>
    </Sheet>
  );
}

/* ————————————————————— Split bill ————————————————————— */

export function SplitSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const fmt = useFmt();
  const [amountRaw, setAmountRaw] = useState("");
  const [people, setPeople] = useState(2);
  const amount = parseFloat(amountRaw) || 0;
  const per = people > 0 ? Math.round((amount / people) * 100) / 100 : 0;

  return (
    <Sheet open={open} onClose={onClose} title="Split bill" subtitle="Divide any amount between friends">
      <div className="mt-3">
        <div className="mb-3 flex items-center justify-between rounded-card border border-line bg-surface p-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-soft">People</p>
            <p className="text-sm font-medium text-fg">{people} × {fmt(per)} each</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Fewer people"
              onClick={() => {
                playSfx("tick");
                setPeople((p) => Math.max(2, p - 1));
              }}
              className="flex h-9 w-9 items-center justify-center rounded-plus bg-ink text-white active:scale-95"
            >
              <Minus size={16} strokeWidth={2} />
            </button>
            <span className="w-6 text-center text-lg font-semibold tabular-nums text-fg">{people}</span>
            <button
              type="button"
              aria-label="More people"
              onClick={() => {
                playSfx("tick");
                setPeople((p) => Math.min(12, p + 1));
              }}
              className="flex h-9 w-9 items-center justify-center rounded-plus bg-ink text-white active:scale-95"
            >
              <Plus size={16} strokeWidth={2} />
            </button>
          </div>
        </div>
        <Keypad
          value={amountRaw}
          onChange={setAmountRaw}
          onConfirm={() => {
            playSfx("success");
            toast(`Split request sent — ${fmt(per)} each for ${people}`, { tone: "success" });
            setAmountRaw("");
            onClose();
          }}
          confirmDisabled={amount <= 0}
          confirmLabel="Send split requests"
          banner={<p className="mt-1 text-sm font-semibold tabular-nums text-fg">{fmt(per)} per person</p>}
        />
      </div>
    </Sheet>
  );
}

/* ————————————————————— Exchange (indicative) ————————————————————— */

const RATES: Record<string, number> = { ETB: 1, USD: 122, EUR: 132, GBP: 143, KES: 0.95, JPY: 0.78 };

export function ExchangeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const fmt = useFmt();
  const [from, setFrom] = useState("ETB");
  const [to, setTo] = useState("USD");
  const [amountRaw, setAmountRaw] = useState("");
  const amount = parseFloat(amountRaw) || 0;
  const converted = (amount * (RATES[to] ?? 1)) / (RATES[from] ?? 1);

  return (
    <Sheet open={open} onClose={onClose} title="Exchange" subtitle="Quick rate check">
      <div className="mt-3">
        <div className="grid grid-cols-2 gap-2">
          {(["From", "To"] as const).map((slot, i) => (
            <div key={slot}>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-fg-soft">{slot}</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(RATES).map((code) => {
                  const active = i === 0 ? from === code : to === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        playSfx("tick");
                        if (i === 0) setFrom(code);
                        else setTo(code);
                      }}
                      className={
                        "rounded-pill border-[1.5px] px-3 py-1.5 text-xs font-semibold transition-colors " +
                        (active ? "border-transparent bg-accent text-accent-ink" : "border-line bg-surface text-fg")
                      }
                    >
                      {code}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Keypad
            value={amountRaw}
            onChange={setAmountRaw}
            onConfirm={() => {
              playSfx("success");
              toast(`Quote saved — ${fmt(amount)} → ${to}`, { tone: "success" });
            }}
            confirmLabel="Get quote"
            banner={
              amount > 0 ? (
                <p className="mt-1 text-sm font-semibold tabular-nums text-fg">
                  {fmt(amount)} {from} ≈ {converted.toLocaleString("en-US", { maximumFractionDigits: 2 })} {to}
                </p>
              ) : undefined
            }
          />
        </div>
        <p className="mt-3 text-center text-[11px] text-fg-soft">Indicative demo rates — not live quotes.</p>
      </div>
    </Sheet>
  );
}
