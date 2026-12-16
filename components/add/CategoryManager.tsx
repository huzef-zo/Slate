"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Sheet from "@/components/ui/Sheet";
import { SlateIcon, ICONS } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { playSfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { useSlate } from "@/lib/store";
import type { Category } from "@/lib/types";

export interface CategoryManagerProps {
  open: boolean;
  type: "expense" | "income";
  onClose: () => void;
}

const ICON_CHOICES = [
  "ShoppingCart", "UtensilsCrossed", "Coffee", "Bus", "Car", "Plane", "House", "Sofa",
  "Wrench", "Shirt", "Gift", "HeartPulse", "Gamepad2", "Monitor", "Smartphone", "BookOpen",
  "GraduationCap", "PawPrint", "Baby", "Popcorn", "Wine", "Landmark", "Coins", "Briefcase",
  "TrendingUp", "Trophy", "Sparkles", "Music", "Fuel", "Cake", "Scissors", "Dumbbell",
];

/** Category manager — create / rename / delete custom categories (persisted). */
export default function CategoryManager({ open, type, onClose }: CategoryManagerProps) {
  const categories = useSlate((s) => s.categories);
  const addCategory = useSlate((s) => s.addCategory);
  const renameCategory = useSlate((s) => s.renameCategory);
  const deleteCategory = useSlate((s) => s.deleteCategory);
  const restoreCategory = useSlate((s) => s.restoreCategory);

  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("ShoppingCart");

  const list = categories.filter((c) => c.type === type && c.id !== "settings");
  const closeForm = () => {
    setCreating(false);
    setRenaming(null);
    setName("");
    setIcon("ShoppingCart");
  };

  const submit = () => {
    const label = name.trim();
    if (!label) return;
    if (renaming) {
      renameCategory(renaming.id, label);
      toast("Category renamed", { tone: "success" });
    } else {
      const hue = list.length % 8;
      addCategory({ label, icon, type, hue });
      playSfx("success");
      toast(`“${label}” added`, { tone: "success" });
    }
    closeForm();
  };

  const remove = (cat: Category) => {
    const res = deleteCategory(cat.id);
    if (!res.ok) {
      toast(res.error, { tone: "error" });
      return;
    }
    playSfx("whoosh");
    toast(`“${cat.label}” deleted`, {
      tone: "error",
      action: { label: "Undo", run: () => restoreCategory(res.snapshot) },
    });
  };

  return (
    <Sheet open={open} onClose={onClose} title={renaming ? "Rename category" : creating ? "New category" : "Manage categories"}>
      {!creating && !renaming ? (
        <div className="mt-3">
          <div className="space-y-2">
            {list.map((cat) => (
              <div key={cat.id} className="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-line text-fg">
                  <SlateIcon name={cat.icon} size={19} strokeWidth={1.5} />
                </div>
                <p className="min-w-0 flex-1 truncate text-[15px] font-medium text-fg">
                  {cat.label}
                  {cat.custom && <span className="ml-2 rounded-pill bg-paper2 px-2 py-0.5 text-[10px] font-semibold text-fg-soft">custom</span>}
                </p>
                <button
                  type="button"
                  aria-label={`Rename ${cat.label}`}
                  onClick={() => {
                    playSfx("tick");
                    setRenaming(cat);
                    setName(cat.label);
                  }}
                  className="rounded-full p-2 text-fg-soft active:bg-paper2"
                >
                  <Pencil size={15} strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${cat.label}`}
                  onClick={() => remove(cat)}
                  className="rounded-full p-2 text-expense active:bg-paper2"
                >
                  <Trash2 size={15} strokeWidth={1.7} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              playSfx("tick");
              setCreating(true);
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-pill bg-ink py-4 text-[15px] font-semibold text-white active:scale-[0.99]"
          >
            <Plus size={17} strokeWidth={2} /> New category
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name"
            maxLength={24}
            className="w-full rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3 text-sm text-fg placeholder:text-fg-soft/60 focus:border-accent focus:outline-none"
          />
          {!renaming && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-soft">Icon</p>
              <div className="grid grid-cols-8 gap-2">
                {ICON_CHOICES.map((name2) => (
                  <button
                    key={name2}
                    type="button"
                    aria-label={name2}
                    onClick={() => setIcon(name2)}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] transition-colors",
                      icon === name2 ? "border-transparent bg-accent text-accent-ink" : "border-line bg-surface text-fg"
                    )}
                  >
                    {ICONS[name2] ? <SlateIcon name={name2} size={16} strokeWidth={1.6} /> : null}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={closeForm}
              className="flex-1 rounded-pill border-[1.5px] border-line bg-surface py-4 text-[15px] font-semibold text-fg"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!name.trim()}
              onClick={submit}
              className="flex-1 rounded-pill bg-ink py-4 text-[15px] font-semibold text-white disabled:opacity-40"
            >
              {renaming ? "Rename" : "Add category"}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
