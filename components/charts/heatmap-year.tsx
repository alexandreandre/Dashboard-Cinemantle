"use client";

import { useMemo } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { HeatmapYearCell } from "@/types/puzzles-api";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"] as const;

type MatrixCell =
  | { kind: "day"; date: string; difficulty: number | null }
  | { kind: "out" };

function buildMonthRows(
  year: number,
  month: number,
  map: Map<string, number | null>,
): MatrixCell[][] {
  const first = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const pad = (first.getUTCDay() + 6) % 7;
  const flat: MatrixCell[] = [];
  for (let i = 0; i < pad; i += 1) flat.push({ kind: "out" });
  for (let day = 1; day <= lastDay; day += 1) {
    const iso = new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
    const difficulty = map.get(iso);
    flat.push({
      kind: "day",
      date: iso,
      difficulty: difficulty === undefined ? null : difficulty,
    });
  }
  while (flat.length % 7 !== 0) flat.push({ kind: "out" });
  const rows: MatrixCell[][] = [];
  for (let i = 0; i < flat.length; i += 7) rows.push(flat.slice(i, i + 7));
  return rows;
}

function cellClass(difficulty: number | null): string {
  if (difficulty === null) {
    return "border-border/50 bg-muted/25 hover:bg-muted/40";
  }
  if (difficulty < 36) {
    return "border-emerald-700/25 bg-emerald-500/55 hover:bg-emerald-500/70";
  }
  if (difficulty < 56) {
    return "border-lime-700/20 bg-lime-500/40 hover:bg-lime-500/55";
  }
  if (difficulty < 76) {
    return "border-amber-700/25 bg-amber-500/45 hover:bg-amber-500/60";
  }
  return "border-red-700/30 bg-red-500/50 hover:bg-red-500/65";
}

export function HeatmapYear({
  year,
  cells,
  linkDays = true,
}: {
  year: number;
  cells: HeatmapYearCell[];
  /** Si faux, les cases jour ne sont pas cliquables (aperçu uniquement). */
  linkDays?: boolean;
}) {
  const map = useMemo(
    () => new Map(cells.map((c) => [c.date, c.difficulty] as const)),
    [cells],
  );

  const months = useMemo(() => {
    return Array.from({ length: 12 }, (_, month) => ({
      month,
      label: new Intl.DateTimeFormat("fr-FR", {
        month: "short",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(year, month, 1))),
      rows: buildMonthRows(year, month, map),
    }));
  }, [year, map]);

  return (
    <div className="grid gap-6 xl:grid-cols-2 2xl:grid-cols-3">
      {months.map(({ month, label, rows }) => (
        <div key={month} className="space-y-2">
          <p className="text-xs font-medium capitalize text-muted-foreground">
            {label} {year}
          </p>
          <div className="flex gap-1">
            <div className="w-4 shrink-0" aria-hidden />
            <div className="grid grid-cols-7 gap-1 text-[10px] font-medium text-muted-foreground">
              {WEEKDAYS.map((d, i) => (
                <span key={`${month}-${i}`} className="text-center">
                  {d}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {rows.map((row, ri) => (
              <div key={ri} className="flex gap-1">
                <span className="w-4 shrink-0 text-[10px] text-muted-foreground/70" aria-hidden />
                <div className="grid flex-1 grid-cols-7 gap-1">
                  {row.map((cell, ci) => {
                    if (cell.kind === "out") {
                      return (
                        <div
                          key={`${ri}-${ci}`}
                          className="aspect-square rounded-sm border border-transparent bg-transparent"
                          aria-hidden
                        />
                      );
                    }
                    const title =
                      cell.difficulty === null
                        ? `${cell.date} — pas encore joué`
                        : `${cell.date} — difficulté ${cell.difficulty}`;
                    const inner = (
                      <span
                        title={title}
                        className={cn(
                          "block aspect-square min-h-[10px] rounded-sm border transition-colors duration-150",
                          cellClass(cell.difficulty),
                        )}
                      />
                    );
                    return (
                      <div key={cell.date} className="min-w-0">
                        {linkDays ? (
                          <Link
                            href={`/puzzles/${cell.date}`}
                            className="block outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            aria-label={`Puzzle du ${cell.date}`}
                          >
                            {inner}
                          </Link>
                        ) : (
                          inner
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
