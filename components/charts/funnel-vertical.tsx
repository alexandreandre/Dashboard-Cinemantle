"use client";

import type { FunnelStep } from "@/types/players-api";
import { cn } from "@/lib/utils";

export function FunnelVertical({ steps }: { steps: FunnelStep[] }) {
  const max = steps[0]?.count ?? 1;

  return (
    <div className="mx-auto flex max-w-md flex-col gap-3">
      {steps.map((step, i) => {
        const prev = steps[i - 1]?.count ?? max;
        const rate = prev > 0 ? (step.count / prev) * 100 : 0;
        const widthPct = max > 0 ? (step.count / max) * 100 : 0;
        return (
          <div key={step.id} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">{step.label}</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                {step.count.toLocaleString("fr-FR")}
                {i > 0 ? (
                  <span className="ml-2 text-[10px] text-muted-foreground">
                    ({rate.toFixed(1)} %)
                  </span>
                ) : null}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted">
              <div
                className={cn(
                  "h-2 rounded-full bg-blue-500 transition-[width] duration-300 ease-out",
                  step.id === "shared" && "bg-amber-500",
                )}
                style={{ width: `${Math.max(6, widthPct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
