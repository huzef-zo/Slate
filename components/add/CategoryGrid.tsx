"use client";

import { SlateIcon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { playSfx } from "@/lib/sound";
import type { Category } from "@/lib/types";

export interface CategoryGridProps {
  categories: Category[];
  selected?: string;
  onSelect: (id: string) => void;
  onSettings?: () => void;
}

/** 4-column category grid — the video's white circle tiles; selected fills ink. */
export default function CategoryGrid({ categories, selected, onSelect, onSettings }: CategoryGridProps) {
  return (
    <div className="grid grid-cols-4 gap-x-2 gap-y-5">
      {categories.map((cat) => {
        const active = cat.id === selected;
        if (cat.id === "settings" && onSettings) {
          return (
            <GridTile key={cat.id} label={cat.label} onClick={onSettings}>
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-line bg-surface text-fg">
                <SlateIcon name={cat.icon} size={22} strokeWidth={1.5} />
              </div>
            </GridTile>
          );
        }
        return (
          <GridTile
            key={cat.id}
            label={cat.label}
            onClick={() => {
              playSfx("tick");
              onSelect(cat.id);
            }}
          >
            <div
              className={cn(
                "flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200",
                active ? "border-transparent bg-accent text-accent-ink" : "border-line bg-surface text-fg"
              )}
            >
              <SlateIcon name={cat.icon} size={22} strokeWidth={active ? 1.9 : 1.5} />
            </div>
          </GridTile>
        );
      })}
    </div>
  );
}

function GridTile({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-2 focus-visible:outline-none"
    >
      {children}
      <span className="max-w-full truncate px-0.5 text-[11px] leading-tight text-fg-soft">{label}</span>
    </button>
  );
}
