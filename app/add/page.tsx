"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, History } from "lucide-react";
import Screen from "@/components/shell/Screen";
import Segmented from "@/components/ui/Segmented";
import TxEditor from "@/components/add/TxEditor";
import { playSfx } from "@/lib/sound";
import type { TxType } from "@/lib/types";

const TYPE_OPTIONS = [
  { id: "expense", label: "Expense", icon: ArrowUpRight, iconColor: "#F04E4E" },
  { id: "income", label: "Income", icon: ArrowDownLeft, iconColor: "#19C37D" },
  { id: "transfer", label: "Transfer", icon: ArrowLeftRight, iconColor: "#4D7CFE" },
];

function AddInner() {
  const router = useRouter();
  const params = useSearchParams();
  const tabParam = params.get("tab");
  const [tab, setTab] = useState<TxType>("expense");

  // The nav's "Transfers" item links to /add?tab=transfer.
  useEffect(() => {
    if (tabParam === "expense" || tabParam === "income" || tabParam === "transfer") {
      setTab(tabParam);
    }
  }, [tabParam]);

  return (
    <Screen
      header={
        <div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                playSfx("tick");
                router.push("/");
              }}
              className="text-sm font-medium text-white/70 active:text-white"
            >
              Cancel
            </button>
            <p className="text-base font-semibold text-white">Add</p>
            <button
              type="button"
              aria-label="History"
              onClick={() => {
                playSfx("tick");
                router.push("/activity");
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
            >
              <History size={16} strokeWidth={1.7} />
            </button>
          </div>
          <div className="mt-4">
            <Segmented
              tone="ink"
              ariaLabel="Transaction type"
              options={TYPE_OPTIONS}
              value={tab}
              onChange={(id) => setTab(id as TxType)}
            />
          </div>
        </div>
      }
    >
      <TxEditor tab={tab} onTabChange={setTab} />
    </Screen>
  );
}

export default function AddPage() {
  return (
    <Suspense fallback={null}>
      <AddInner />
    </Suspense>
  );
}
