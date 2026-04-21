"use client";

import React, { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

type Heatmap24hProps = {
  countries: string[];
  values: number[][];
};

function heatColor(value: number, max: number): string {
  if (max <= 0) return "hsl(var(--muted))";
  const t = Math.min(1, value / max);
  const r = Math.round(16 + t * 200);
  const g = Math.round(24 + t * 180);
  const b = Math.round(40 + t * 120);
  return `rgb(${r} ${g} ${b})`;
}

export function Heatmap24h({ countries, values }: Heatmap24hProps) {
  const [nowHour, setNowHour] = useState<number | null>(null);
  useEffect(() => {
    setNowHour(new Date().getHours());
  }, []);

  const max = useMemo(() => {
    let m = 0;
    for (const row of values) {
      for (const v of row) m = Math.max(m, v);
    }
    return m || 1;
  }, [values]);

  return (
    <div className="overflow-x-auto">
      <div
        className="inline-grid gap-px rounded-md border border-border bg-border p-px"
        style={{
          gridTemplateColumns: `72px repeat(24, minmax(0, 1fr))`,
        }}
      >
        <div />
        {Array.from({ length: 24 }, (_, h) => (
          <div
            key={h}
            className="bg-card px-0.5 py-1 text-center text-[9px] font-mono tabular-nums text-muted-foreground"
          >
            {h}
          </div>
        ))}
        {countries.map((country, ri) => (
          <React.Fragment key={country}>
            <div className="flex items-center bg-card px-2 py-1 text-xs font-medium text-muted-foreground">
              {country}
            </div>
            {Array.from({ length: 24 }, (_, hi) => {
              const v = values[ri]?.[hi] ?? 0;
              return (
                <div
                  key={`${country}-${hi}`}
                  title={`${country} ${hi}h — ${v}`}
                  className={cn(
                    "h-7 min-w-[14px] border border-transparent",
                    nowHour !== null &&
                      hi === nowHour &&
                      "ring-1 ring-amber-500/60 ring-offset-1 ring-offset-background",
                  )}
                  style={{ backgroundColor: heatColor(v, max) }}
                />
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
