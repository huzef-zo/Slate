"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CircleCheck, Info, TriangleAlert } from "lucide-react";
import { useToasts } from "@/lib/toast";
import { useMotionCfg } from "@/lib/motion";

/** Toast host — optimistic confirmations, undo for destructive actions, 3s, max 2. */
export default function ToastHost() {
  const items = useToasts((s) => s.items);
  const dismiss = useToasts((s) => s.dismiss);
  const cfg = useMotionCfg();
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    setTarget(document.getElementById("slate-toasts"));
  }, []);

  if (!target) return null;

  return createPortal(
    <AnimatePresence>
      {items.map((t) => (
        <motion.div
          key={t.id}
          layout
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={cfg.toast}
          className="pointer-events-auto flex w-full max-w-[370px] items-center gap-2.5 rounded-[18px] border border-white/10 bg-ink px-4 py-3 shadow-[0_18px_44px_rgba(11,12,16,0.4)]"
        >
          {t.tone === "success" && <CircleAlert tone="success" />}
          {t.tone === "error" && <CircleAlert tone="error" />}
          {t.tone === "default" && <Info size={16} className="shrink-0 text-white/60" />}
          <p className="flex-1 truncate text-sm font-medium text-white">{t.message}</p>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                t.action?.run();
                dismiss(t.id);
              }}
              className="shrink-0 rounded-pill bg-white px-3 py-1 text-xs font-semibold text-ink active:scale-95"
            >
              {t.action.label}
            </button>
          )}
        </motion.div>
      ))}
    </AnimatePresence>,
    target
  );
}

function CircleAlert({ tone }: { tone: "success" | "error" }) {
  if (tone === "success") {
    return <CircleCheck size={16} className="shrink-0 text-income" />;
  }
  return <TriangleAlert size={16} className="shrink-0 text-expense" />;
}
