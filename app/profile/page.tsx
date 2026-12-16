"use client";

import { useState } from "react";
import {
  Bell,
  Check,
  ChevronRight,
  CircleDollarSign,
  Download,
  Fingerprint,
  Gauge,
  Info,
  Moon,
  Palette,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Type,
  Volume2,
  VolumeX,
} from "lucide-react";
import Screen from "@/components/shell/Screen";
import Sheet from "@/components/ui/Sheet";
import Switch from "@/components/ui/Switch";
import Slider from "@/components/ui/Slider";
import Segmented from "@/components/ui/Segmented";
import { AccountAvatar } from "@/components/add/TransferTiles";
import AccountEditor from "@/components/profile/AccountEditor";
import ScheduledManager from "@/components/profile/ScheduledManager";
import { effectiveBalance, totalBalance } from "@/lib/derive";
import { CURRENCIES, currencyOf, formatMoney } from "@/lib/money";
import { useFmt } from "@/lib/hooks";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { usePwa } from "@/lib/pwa";
import { useSlate } from "@/lib/store";
import type { Account } from "@/lib/types";

const ACCENTS = [
  { hex: "#0B0C10", label: "Ink Black (video)" },
  { hex: "#19C37D", label: "Income green" },
  { hex: "#4D7CFE", label: "Transfer blue" },
  { hex: "#E9B44C", label: "Gold" },
  { hex: "#8B5CF6", label: "Violet" },
  { hex: "#D64FA6", label: "Magenta" },
  { hex: "#0EA5A0", label: "Teal" },
];

export default function ProfilePage() {
  const settings = useSlate((s) => s.settings);
  const accounts = useSlate((s) => s.accounts);
  const cards = useSlate((s) => s.cards);
  const categories = useSlate((s) => s.categories);
  const transactions = useSlate((s) => s.transactions);
  const scheduled = useSlate((s) => s.scheduled);
  const data = useSlate((s) => s);
  const setCurrency = useSlate((s) => s.setCurrency);
  const setAccent = useSlate((s) => s.setAccent);
  const setAppName = useSlate((s) => s.setAppName);
  const setDark = useSlate((s) => s.setDark);
  const setSound = useSlate((s) => s.setSound);
  const setMotion = useSlate((s) => s.setMotion);
  const setFaceId = useSlate((s) => s.setFaceId);
  const setNotifications = useSlate((s) => s.setNotifications);
  const resetSeed = useSlate((s) => s.resetSeed);
  const fmt = useFmt();
  const { canInstall, install } = usePwa();

  const [currencySheet, setCurrencySheet] = useState(false);
  const [accentSheet, setAccentSheet] = useState(false);
  const [nameSheet, setNameSheet] = useState(false);
  const [nameDraft, setNameDraft] = useState(settings.appName);
  const [accountEditor, setAccountEditor] = useState<Account | undefined>(undefined);
  const [accountEditorOpen, setAccountEditorOpen] = useState(false);
  const [scheduledSheet, setScheduledSheet] = useState(false);
  const [resetSheet, setResetSheet] = useState(false);

  const cur = currencyOf(settings.currency);

  const exportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      accounts,
      cards,
      categories,
      transactions,
      budgets: data.budgets,
      scheduled,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "slate-export.json";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    playSfx("success");
    toast("Exported slate-export.json", { tone: "success" });
  };

  const motionLabel = settings.motion < 40 ? "Calm" : settings.motion <= 80 ? "Normal" : "Snappy";

  return (
    <Screen
      header={
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-xl font-semibold text-ink">
            {settings.appName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold text-white">{settings.appName}</h1>
            <p className="text-[13px] text-white/55">Personal wallet · {transactions.length} records</p>
          </div>
        </div>
      }
    >
      {/* stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total balance", value: fmt(totalBalance(data)) },
          { label: "Cards", value: String(cards.length) },
          { label: "Categories", value: String(categories.filter((c) => c.id !== "settings").length) },
        ].map((s) => (
          <div key={s.label} className="rounded-card border border-line bg-surface p-3.5">
            <p className="text-[10px] uppercase tracking-wide text-fg-soft">{s.label}</p>
            <p className="mt-1 truncate text-sm font-semibold tabular-nums text-fg">{s.value}</p>
          </div>
        ))}
      </div>

      {/* preferences */}
      <SectionTitle>Preferences</SectionTitle>
      <div className="rounded-card border border-line bg-surface">
        <Row icon={CircleDollarSign} label="Currency" value={`${cur.code} · ${cur.symbol}`} onClick={() => setCurrencySheet(true)} />
        <Divider />
        <Row icon={Palette} label="Accent" value={<span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-full border border-line" style={{ background: settings.accent }} />{ACCENTS.find((a) => a.hex === settings.accent)?.label ?? "Custom"}</span>} onClick={() => setAccentSheet(true)} />
        <Divider />
        <Row icon={Type} label="App name" value={settings.appName} onClick={() => { setNameDraft(settings.appName); setNameSheet(true); }} />
        <Divider />
        <ToggleRow icon={Moon} label="Dark appearance" checked={settings.dark} onChange={setDark} />
        <Divider />
        <ToggleRow icon={settings.sound ? Volume2 : VolumeX} label="Sounds" checked={settings.sound} onChange={setSound} />
        <Divider />
        <ToggleRow icon={Bell} label="Notifications" checked={settings.notifications} onChange={setNotifications} />
        <Divider />
        <ToggleRow icon={Fingerprint} label="Face ID lock" checked={settings.faceId} onChange={setFaceId} />
        <Divider />
        <div className="flex items-center gap-3 px-4 py-3.5">
          <Gauge size={17} strokeWidth={1.6} className="shrink-0 text-fg-soft" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <p className="text-sm text-fg">Motion</p>
              <p className="text-xs font-medium text-fg-soft">
                {motionLabel} · {settings.motion}
              </p>
            </div>
            <Slider ariaLabel="Motion intensity" min={0} max={100} value={settings.motion} onChange={setMotion} />
          </div>
        </div>
      </div>

      {/* accounts */}
      <SectionTitle>Accounts</SectionTitle>
      <div className="rounded-card border border-line bg-surface p-2">
        {accounts.length === 0 && <p className="p-3 text-sm text-fg-soft">No accounts yet.</p>}
        {accounts.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => {
              playSfx("tick");
              setAccountEditor(a);
              setAccountEditorOpen(true);
            }}
            className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left active:bg-paper2"
          >
            <AccountAvatar account={a} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-fg">
                {a.name}
                {a.last4 ? ` ···· ${a.last4}` : ""}
              </p>
              <p className="text-xs capitalize text-fg-soft">{a.kind}</p>
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums text-fg">{fmt(effectiveBalance(data, a.id))}</p>
            <ChevronRight size={15} strokeWidth={2} className="shrink-0 text-fg-soft" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            playSfx("tick");
            setAccountEditor(undefined);
            setAccountEditorOpen(true);
          }}
          className="flex w-full items-center gap-2 rounded-2xl p-3 text-sm font-semibold text-fg-soft active:bg-paper2"
        >
          <Pencil size={14} strokeWidth={1.8} /> Add account
        </button>
      </div>

      {/* scheduled transfers */}
      <SectionTitle>Automation</SectionTitle>
      <div className="rounded-card border border-line bg-surface">
        <Row
          icon={Sparkles}
          label="Scheduled transfers"
          value={`${scheduled.length} · ${scheduled.filter((s) => s.paused).length} paused`}
          onClick={() => setScheduledSheet(true)}
        />
        <Divider />
        <Row icon={Download} label="Export data (JSON)" value="slate-export.json" onClick={exportJson} />
        {canInstall && (
          <>
            <Divider />
            <Row
              icon={ShieldCheck}
              label="Install app"
              value="Add to home screen"
              onClick={async () => {
                await install();
                toast("Install prompt shown", { tone: "default" });
              }}
            />
          </>
        )}
      </div>

      {/* danger zone */}
      <SectionTitle>Reset</SectionTitle>
      <div className="rounded-card border border-line bg-surface">
        <Row icon={RotateCcw} label="Reset to defaults" value="Restores the video look" danger onClick={() => setResetSheet(true)} />
      </div>

      <div className="mt-6 flex items-center justify-center gap-1.5 pb-2 text-[11px] text-fg-soft">
        <Info size={11} strokeWidth={1.8} />
        {settings.appName} v2.0 · video-locked design · built with Next.js
      </div>

      {/* ————— sheets ————— */}

      <Sheet open={currencySheet} onClose={() => setCurrencySheet(false)} title="Currency">
        <p className="mt-1 text-xs text-fg-soft">Every figure in the app re-prices immediately. No conversion is applied — amounts keep their numeric value.</p>
        <div className="mt-3 space-y-2">
          {CURRENCIES.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => {
                playSfx("tick");
                setCurrency(c.code);
                toast(`Prices now shown in ${c.code} (${c.symbol})`, { tone: "success" });
                setCurrencySheet(false);
              }}
              className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-left"
            >
              <span className="w-10 text-sm font-semibold text-fg">{c.symbol}</span>
              <div className="flex-1">
                <p className="text-[15px] font-semibold text-fg">{c.code}</p>
                <p className="text-xs text-fg-soft">{c.name}</p>
              </div>
              <span className="text-xs tabular-nums text-fg-soft">{formatMoney(1234.5, c.code)}</span>
              {settings.currency === c.code && <Check size={16} strokeWidth={2.2} className="text-accent" />}
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={accentSheet} onClose={() => setAccentSheet(false)} title="Accent">
        <p className="mt-1 text-xs text-fg-soft">The accent drives selected tiles, sliders, switches and highlights — the ink/paper structure always stays.</p>
        <div className="mt-4 space-y-2">
          {ACCENTS.map((a) => (
            <button
              key={a.hex}
              type="button"
              onClick={() => {
                playSfx("tick");
                setAccent(a.hex);
              }}
              className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-left"
            >
              <span className="h-6 w-6 rounded-full border border-line" style={{ background: a.hex }} />
              <p className="flex-1 text-[15px] font-medium text-fg">{a.label}</p>
              <p className="text-xs text-fg-soft">{a.hex}</p>
              {settings.accent === a.hex && <Check size={16} strokeWidth={2.2} className="text-accent" />}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-card border border-line bg-surface p-3.5">
          <input
            type="color"
            value={settings.accent}
            onChange={(e) => setAccent(e.target.value)}
            aria-label="Custom accent color"
            className="h-10 w-14 cursor-pointer rounded-xl"
          />
          <div className="flex-1">
            <p className="text-sm font-medium text-fg">Custom color</p>
            <p className="text-xs text-fg-soft">{settings.accent}</p>
          </div>
        </div>
      </Sheet>

      <Sheet open={nameSheet} onClose={() => setNameSheet(false)} title="App name">
        <input
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          maxLength={20}
          placeholder="Slate"
          className="mt-3 w-full rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3 text-sm text-fg placeholder:text-fg-soft/60 focus:border-accent focus:outline-none"
        />
        <button
          type="button"
          disabled={!nameDraft.trim()}
          onClick={() => {
            setAppName(nameDraft.trim());
            playSfx("success");
            toast("App name updated", { tone: "success" });
            setNameSheet(false);
          }}
          className="mt-4 w-full rounded-pill bg-ink py-4 text-[15px] font-semibold text-white disabled:opacity-40"
        >
          Save name
        </button>
      </Sheet>

      <AccountEditor account={accountEditor} open={accountEditorOpen} onClose={() => setAccountEditorOpen(false)} />
      <ScheduledManager open={scheduledSheet} onClose={() => setScheduledSheet(false)} />

      <Sheet open={resetSheet} onClose={() => setResetSheet(false)} title="Reset to defaults?">
        <p className="mt-2 text-sm leading-relaxed text-fg-soft">
          This restores the seed accounts, cards, categories, transactions, budgets and schedules, and resets the
          video look: ETB (Br), ink-black accent, light paper appearance, sounds on, motion 70.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => setResetSheet(false)}
            className="flex-1 rounded-pill border-[1.5px] border-line bg-surface py-3.5 text-sm font-semibold text-fg"
          >
            Keep my data
          </button>
          <button
            type="button"
            onClick={() => {
              resetSeed();
              playSfx("success");
              toast("Slate restored to defaults", { tone: "success" });
              setResetSheet(false);
            }}
            className="flex-1 rounded-pill bg-expense py-3.5 text-sm font-semibold text-white"
          >
            Reset
          </button>
        </div>
      </Sheet>
    </Screen>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2.5 mt-7 text-sm font-semibold text-fg">{children}</h2>;
}

function Divider() {
  return <div className="mx-4 h-px bg-line" />;
}

function Row({
  icon: Icon,
  label,
  value,
  onClick,
  danger = false,
}: {
  icon: typeof Palette;
  label: string;
  value: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-paper2">
      <Icon size={17} strokeWidth={1.6} className={danger ? "shrink-0 text-expense" : "shrink-0 text-fg-soft"} />
      <p className={"flex-1 text-sm " + (danger ? "font-medium text-expense" : "text-fg")}>{label}</p>
      {typeof value === "string" ? <p className="max-w-[45%] truncate text-xs text-fg-soft">{value}</p> : value}
      <ChevronRight size={15} strokeWidth={2} className="shrink-0 text-fg-soft" />
    </button>
  );
}

function ToggleRow({
  icon: Icon,
  label,
  checked,
  onChange,
}: {
  icon: typeof Palette;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <Icon size={17} strokeWidth={1.6} className="shrink-0 text-fg-soft" />
      <p className="flex-1 text-sm text-fg">{label}</p>
      <Switch ariaLabel={label} checked={checked} onChange={onChange} />
    </div>
  );
}
