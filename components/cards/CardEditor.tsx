"use client";

import { useEffect, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import Sheet from "@/components/ui/Sheet";
import Segmented from "@/components/ui/Segmented";
import Slider from "@/components/ui/Slider";
import { cardBackground, CARD_KINDS, genCardNumbers, TIER_GRADIENTS } from "@/lib/cards";
import { useFmt } from "@/lib/hooks";
import { cn } from "@/lib/cn";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";
import type { Card, CardKind, CardTier } from "@/lib/types";

interface CardEditorSheetProps {
  open: boolean;
  onClose: () => void;
}

type Mode = { kind: "list" } | { kind: "create" } | { kind: "edit"; card: Card };

/** Card editor — create, edit (rename/re-tier/re-color/limit), reorder by drag, delete + undo. */
export default function CardEditor({ open, onClose }: CardEditorSheetProps) {
  const cards = useSlate((s) => s.cards);
  const reorderCards = useSlate((s) => s.reorderCards);
  const addCard = useSlate((s) => s.addCard);
  const updateCard = useSlate((s) => s.updateCard);
  const deleteCard = useSlate((s) => s.deleteCard);
  const restoreCard = useSlate((s) => s.restoreCard);
  const fmt = useFmt();

  const [mode, setMode] = useState<Mode>({ kind: "list" });

  useEffect(() => {
    if (!open) setMode({ kind: "list" });
  }, [open]);

  const ids = cards.map((c) => c.id);

  const remove = (card: Card) => {
    const index = cards.findIndex((c) => c.id === card.id);
    const snapshot = deleteCard(card.id);
    if (snapshot) {
      playSfx("whoosh");
      toast(`${card.name} card deleted`, {
        tone: "error",
        action: { label: "Undo", run: () => restoreCard(snapshot, index) },
      });
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={mode.kind === "list" ? "Your cards" : mode.kind === "create" ? "New card" : "Edit card"}>
      {mode.kind === "list" ? (
        <div className="mt-3">
          {cards.length === 0 && (
            <p className="rounded-card border border-dashed border-line bg-surface p-6 text-center text-sm text-fg-soft">
              No cards yet — create your first one.
            </p>
          )}
          <Reorder.Group axis="y" values={ids} onReorder={(next) => reorderCards(next as string[])} className="space-y-2.5">
            {cards.map((card) => (
              <EditorRow key={card.id} card={card} onEdit={() => setMode({ kind: "edit", card })} onDelete={() => remove(card)} />
            ))}
          </Reorder.Group>
          <button
            type="button"
            onClick={() => {
              playSfx("tick");
              setMode({ kind: "create" });
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-pill bg-ink py-4 text-[15px] font-semibold text-white active:scale-[0.99]"
          >
            <Plus size={17} strokeWidth={2} /> New card
          </button>
        </div>
      ) : (
        <CardForm
          editing={mode.kind === "edit" ? mode.card : undefined}
          onCancel={() => setMode({ kind: "list" })}
          onSubmit={(draft) => {
            if (mode.kind === "edit") {
              updateCard(mode.card.id, draft);
              toast(`${draft.name} updated`, { tone: "success" });
            } else {
              const nums = genCardNumbers();
              addCard({
                name: draft.name,
                label: draft.label,
                tier: draft.tier,
                color: draft.color,
                kind: draft.kind,
                limit: draft.limit,
                ...nums,
                settings: { contactless: true, online: true, atm: false, alerts: true },
              });
              playSfx("success");
              toast(`${draft.name} card created`, { tone: "success" });
            }
            setMode({ kind: "list" });
          }}
        />
      )}
    </Sheet>
  );
}

function EditorRow({ card, onEdit, onDelete }: { card: Card; onEdit: () => void; onDelete: () => void }) {
  const controls = useDragControls();
  const fmt = useFmt();
  return (
    <Reorder.Item
      value={card.id}
      dragListener={false}
      dragControls={controls}
      className="flex items-center gap-3 rounded-card border border-line bg-surface p-3"
    >
      <button
        type="button"
        aria-label={`Reorder ${card.name}`}
        onPointerDown={(e) => controls.start(e)}
        className="cursor-grab touch-none p-1 text-fg-soft active:cursor-grabbing"
      >
        <GripVertical size={18} strokeWidth={1.7} />
      </button>
      <div
        className="h-9 w-14 shrink-0 rounded-lg border border-black/10"
        style={{ background: cardBackground(card) }}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-fg">{card.name}</p>
        <p className="truncate text-xs text-fg-soft">
          {card.kind} · •••• {card.last4} · {fmt(card.limit)} limit
        </p>
      </div>
      <button type="button" aria-label={`Edit ${card.name}`} onClick={onEdit} className="rounded-full p-2 text-fg-soft active:bg-paper2">
        <Pencil size={16} strokeWidth={1.7} />
      </button>
      <button type="button" aria-label={`Delete ${card.name}`} onClick={onDelete} className="rounded-full p-2 text-expense active:bg-paper2">
        <Trash2 size={16} strokeWidth={1.7} />
      </button>
    </Reorder.Item>
  );
}

interface CardFormProps {
  editing?: Card;
  onCancel: () => void;
  onSubmit: (draft: { name: string; label: string; tier: CardTier; color?: string; kind: CardKind; limit: number }) => void;
}

function CardForm({ editing, onCancel, onSubmit }: CardFormProps) {
  const [name, setName] = useState(editing?.name ?? "");
  const [label, setLabel] = useState(editing?.label ?? "Platinum physical");
  const [tier, setTier] = useState<CardTier>(editing?.tier ?? "platinum");
  const [custom, setCustom] = useState<string | null>(editing?.color ?? null);
  const [kind, setKind] = useState<CardKind>(editing?.kind ?? "Physical");
  const [limit, setLimit] = useState(editing?.limit ?? 10000);
  const fmt = useFmt();

  const valid = name.trim().length > 0;

  return (
    <div className="mt-3 space-y-5">
      <Field label="Name">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Everyday"
          maxLength={24}
          className="w-full rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3 text-sm text-fg placeholder:text-fg-soft/60 focus:border-accent focus:outline-none"
        />
      </Field>
      <Field label="Label">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Platinum physical"
          maxLength={32}
          className="w-full rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3 text-sm text-fg placeholder:text-fg-soft/60 focus:border-accent focus:outline-none"
        />
      </Field>
      <Field label="Finish">
        <div className="flex gap-2">
          {(Object.keys(TIER_GRADIENTS) as CardTier[]).map((t) => (
            <button
              key={t}
              type="button"
              aria-label={`${t} finish`}
              onClick={() => {
                playSfx("tick");
                setTier(t);
                setCustom(null);
              }}
              className={cn(
                "h-11 flex-1 rounded-xl border-2 transition-colors",
                tier === t && !custom ? "border-accent" : "border-transparent"
              )}
              style={{ background: TIER_GRADIENTS[t] }}
            />
          ))}
        </div>
      </Field>
      <Field label="Custom color (optional)">
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={custom ?? "#EDEDF1"}
            onChange={(e) => setCustom(e.target.value)}
            aria-label="Custom card color"
            className="h-10 w-16 cursor-pointer rounded-xl"
          />
          {custom && (
            <button type="button" onClick={() => setCustom(null)} className="text-xs font-medium text-fg-soft underline">
              Use tier finish
            </button>
          )}
        </div>
      </Field>
      <Field label="Kind">
        <Segmented
          tone="paper"
          ariaLabel="Card kind"
          options={CARD_KINDS.map((k) => ({ id: k, label: k }))}
          value={kind}
          onChange={(id) => setKind(id as CardKind)}
        />
      </Field>
      <Field label={`Monthly limit — ${fmt(limit)}`}>
        <Slider ariaLabel="Card limit" min={500} max={100000} step={500} value={limit} onChange={setLimit} />
      </Field>
      <div className="flex gap-3 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-pill border-[1.5px] border-line bg-surface py-4 text-[15px] font-semibold text-fg active:scale-[0.99]"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!valid}
          onClick={() => {
            playSfx("tick");
            onSubmit({
              name: name.trim(),
              label: label.trim() || `${tier} ${kind.toLowerCase()}`,
              tier,
              color: custom ?? undefined,
              kind,
              limit,
            });
          }}
          className="flex-1 rounded-pill bg-ink py-4 text-[15px] font-semibold text-white active:scale-[0.99] disabled:opacity-40"
        >
          {editing ? "Save changes" : "Create card"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-fg-soft">{label}</p>
      {children}
    </div>
  );
}
