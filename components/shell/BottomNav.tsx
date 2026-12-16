"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeftRight, CreditCard, House, User } from "lucide-react";
import { cn } from "@/lib/cn";
import { playSfx } from "@/lib/sound";

const ITEMS = [
  { href: "/", label: "Home", icon: House },
  { href: "/add?tab=transfer", label: "Transfers", icon: ArrowLeftRight, match: "/add" },
  { href: "/cards", label: "Cards", icon: CreditCard, match: "/cards" },
  { href: "/profile", label: "Profile", icon: User, match: "/profile" },
];

/** Floating black pill nav — white active circle, iOS-style spacing. */
export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-[55] -translate-x-1/2"
    >
      <div className="flex items-center gap-1 rounded-pill border border-white/10 bg-ink p-1.5 shadow-[0_18px_40px_rgba(11,12,16,0.4)]">
        {ITEMS.map((it) => {
          const active = it.match === "/" ? pathname === "/" : pathname.startsWith(it.match ?? it.href);
          const Icon = it.icon;
          return (
            <Link
              key={it.label}
              href={it.href}
              aria-label={it.label}
              aria-current={active ? "page" : undefined}
              onClick={() => playSfx("tick")}
              className="relative flex flex-col items-center gap-1 rounded-pill px-[15px] py-2"
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-pill bg-white"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <Icon
                size={19}
                strokeWidth={active ? 2 : 1.75}
                className={cn("relative", active ? "text-ink" : "text-white/55")}
              />
              <span
                className={cn(
                  "relative text-[9px] font-medium leading-none",
                  active ? "text-white/90" : "text-white/45"
                )}
              >
                {it.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
