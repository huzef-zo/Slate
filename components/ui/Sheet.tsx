"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { cn } from "@/lib/cn";
import { useMotionCfg } from "@/lib/motion";
import { playSfx } from "@/lib/sound";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  contentClassName?: string;
}

/**
 * The single reusable bottom sheet — scrim + spring translateY + grab handle +
 * close on scrim / drag-down / Escape. Renders into the phone column so it
 * never escapes the device frame on desktop.
 */
export default function Sheet({ open, onClose, title, subtitle, children, contentClassName }: SheetProps) {
  const cfg = useMotionCfg();
  const dragControls = useDragControls();
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    setTarget(document.getElementById("slate-sheets"));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) playSfx("whoosh");
  }, [open]);

  if (!target) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="pointer-events-auto absolute inset-0">
          <motion.div
            className="absolute inset-0 bg-ink/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="absolute inset-x-0 bottom-0 flex max-h-[88%] flex-col overflow-hidden rounded-t-sheet border-t border-line bg-surface shadow-[0_-18px_50px_rgba(11,12,16,0.22)]"
            initial={{ y: "102%" }}
            animate={{ y: 0 }}
            exit={{ y: "102%" }}
            transition={cfg.spring}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            onDragEnd={(_e, info) => {
              if (info.offset.y > 110 || info.velocity.y > 750) onClose();
            }}
          >
            <div
              className="flex cursor-grab touch-none justify-center py-2.5 active:cursor-grabbing"
              onPointerDown={(e) => dragControls.start(e)}
            >
              <div className="h-1 w-9 rounded-pill bg-paper2" />
            </div>
            {title && (
              <div className="px-5 pb-1">
                <h2 className="text-lg font-semibold text-fg">{title}</h2>
                {subtitle && <p className="mt-0.5 text-sm text-fg-soft">{subtitle}</p>}
              </div>
            )}
            <div className={cn("scroll-slate flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-2", contentClassName)}>
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    target
  );
}
