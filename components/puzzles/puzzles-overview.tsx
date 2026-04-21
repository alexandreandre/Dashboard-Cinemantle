"use client";

import useSWR from "swr";
import Link from "next/link";
import { HeatmapYear } from "@/components/charts/heatmap-year";
import { PuzzlesSubNav } from "@/components/puzzles/puzzles-sub-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import { formatPercent } from "@/lib/format-numbers";
import type { HeatmapYearData, PuzzlesListData } from "@/types/puzzles-api";

const REFRESH_MS = 30_000;

export function PuzzlesOverview() {
  const year = new Date().getUTCFullYear();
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

  const recent = list?.items.slice(-10).reverse() ?? [];
  const err = heatErr || listErr;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
          Puzzles
        </h1>
        <p className="text-sm text-muted-foreground">
          Puzzle Intelligence : difficulté par jour (vert = plus accessible, rouge = plus
          exigeant), accès archive et file des prochains titres.
        </p>
      </header>

      <PuzzlesSubNav />

      {err ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {(err as Error).message}
        </p>
      ) : null}

      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base font-medium">
            Heatmap {year} (rafraîchissement 30 s)
          </CardTitle>
          <Link
            href="/puzzles/archive"
            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            Archive par année
          </Link>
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
          <CardTitle className="text-base font-medium">Derniers puzzles publiés</CardTitle>
        </CardHeader>
        <CardContent>
          {listLoading && !list ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-md" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun puzzle pour cette année.</p>
          ) : (
            <ul className="divide-y divide-border rounded-md border border-border">
              {recent.map((row) => (
                <li key={row.date} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <Link
                    href={`/puzzles/${row.date}`}
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    {row.date}
                  </Link>
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    {row.movieTitle}
                  </span>
                  <span className="tabular-nums text-xs text-muted-foreground">
                    {formatPercent(row.difficulty, 0)} diff.
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
