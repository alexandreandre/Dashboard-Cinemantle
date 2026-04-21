"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { HeatmapYear } from "@/components/charts/heatmap-year";
import { PuzzlesSubNav } from "@/components/puzzles/puzzles-sub-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import { formatPercent } from "@/lib/format-numbers";
import type { HeatmapYearData, PuzzlesListData } from "@/types/puzzles-api";

const REFRESH_MS = 30_000;
const YEAR_MIN = 2020;
const YEAR_MAX = 2035;

function yearOptions(): number[] {
  const cur = new Date().getUTCFullYear();
  const out: number[] = [];
  for (let y = YEAR_MIN; y <= YEAR_MAX; y += 1) out.push(y);
  return out.filter((y) => y <= cur + 1);
}

export function PuzzlesArchiveView() {
  const defaultYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(defaultYear);
  const heatmapKey = `/api/puzzles/heatmap-year?year=${year}`;
  const listKey = `/api/puzzles/list?year=${year}`;

  const { data: heatmap, error: heatErr, isLoading: heatLoading } = useSWR(
    heatmapKey,
    fetchApiData<HeatmapYearData>,
    { refreshInterval: REFRESH_MS },
  );
  const { data: list, error: listErr, isLoading: listLoading } = useSWR(
    listKey,
    fetchApiData<PuzzlesListData>,
    { refreshInterval: REFRESH_MS },
  );

  const err = heatErr || listErr;
  const years = useMemo(() => yearOptions(), []);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
          Archive puzzles
        </h1>
        <p className="text-sm text-muted-foreground">
          Calendrier et liste complète par année civile (UTC), même modèle de difficulté que la
          vue d’ensemble.
        </p>
      </header>

      <PuzzlesSubNav />

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">Année</span>
        <Select
          value={String(year)}
          onValueChange={(v) => {
            if (v) setYear(Number.parseInt(v, 10));
          }}
        >
          <SelectTrigger className="w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {err ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {(err as Error).message}
        </p>
      ) : null}

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-medium">Heatmap {year}</CardTitle>
        </CardHeader>
        <CardContent>
          {heatLoading && !heatmap ? (
            <Skeleton className="h-[420px] w-full rounded-lg" />
          ) : heatmap ? (
            <HeatmapYear year={heatmap.year} cells={heatmap.cells} />
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-medium">Tous les jours ({year})</CardTitle>
        </CardHeader>
        <CardContent>
          {listLoading && !list ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full rounded-md" />
              ))}
            </div>
          ) : list && list.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun puzzle clos pour cette année.</p>
          ) : list ? (
            <div className="max-h-[min(60vh,520px)] overflow-auto rounded-md border border-border">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-border bg-muted/80 backdrop-blur-sm">
                  <tr>
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-3 py-2 font-medium">Film</th>
                    <th className="px-3 py-2 font-medium tabular-nums">Difficulté</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {list.items.map((row) => (
                    <tr key={row.date} className="hover:bg-muted/40">
                      <td className="px-3 py-2">
                        <Link
                          href={`/puzzles/${row.date}`}
                          className="font-mono text-xs text-primary underline-offset-4 hover:underline"
                        >
                          {row.date}
                        </Link>
                      </td>
                      <td className="max-w-[220px] truncate px-3 py-2 text-muted-foreground">
                        {row.movieTitle}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-muted-foreground">
                        {formatPercent(row.difficulty, 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
