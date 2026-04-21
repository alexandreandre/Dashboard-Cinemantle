"use client";

import type { RetentionCohortRow } from "@/types/players-api";

function cellStyle(pct: number | null): { className: string; title: string } {
  if (pct === null) {
    return {
      className: "bg-muted/50 text-center font-mono text-[10px] tabular-nums text-muted-foreground",
      title: "Non observable",
    };
  }
  let tone =
    "bg-red-500/15 text-center font-mono text-[10px] tabular-nums text-foreground";
  if (pct >= 55) tone = "bg-emerald-500/25 text-center font-mono text-[10px] tabular-nums text-foreground";
  else if (pct >= 35)
    tone = "bg-emerald-500/12 text-center font-mono text-[10px] tabular-nums text-foreground";
  else if (pct >= 20)
    tone = "bg-amber-500/15 text-center font-mono text-[10px] tabular-nums text-foreground";
  return { className: tone, title: `${pct} %` };
}

export function RetentionGrid({ cohorts }: { cohorts: RetentionCohortRow[] }) {
  const dayLabels = Array.from({ length: 31 }, (_, d) => `D${d}`);

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-max min-w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/40">
            <th className="sticky left-0 z-10 min-w-[140px] border-r border-border bg-muted/40 px-2 py-2 text-left text-xs font-medium text-muted-foreground">
              Cohorte
            </th>
            {dayLabels.map((d) => (
              <th
                key={d}
                className="min-w-[36px] border-r border-border px-0.5 py-2 text-center text-[9px] font-medium text-muted-foreground last:border-r-0"
              >
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((row) => (
            <tr key={row.cohortLabel} className="border-b border-border last:border-b-0">
              <td className="sticky left-0 z-10 border-r border-border bg-card px-2 py-1 text-xs font-medium text-foreground">
                {row.cohortLabel}
              </td>
              {row.cells.map((cell, i) => {
                const st = cellStyle(cell);
                return (
                  <td
                    key={i}
                    title={st.title}
                    className={`border-r border-border px-0.5 py-1 last:border-r-0 ${st.className}`}
                  >
                    {cell === null ? "—" : `${Math.round(cell)} %`}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
