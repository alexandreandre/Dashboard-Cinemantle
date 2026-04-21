"use client";

import useSWR from "swr";
import { PuzzlesSubNav } from "@/components/puzzles/puzzles-sub-nav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import { formatPercent } from "@/lib/format-numbers";
import type { PuzzlesCandidatesData } from "@/types/puzzles-api";

const REFRESH_MS = 30_000;

export function PuzzlesCandidatesView() {
  const { data, error, isLoading } = useSWR(
    "/api/puzzles/candidates",
    fetchApiData<PuzzlesCandidatesData>,
    { refreshInterval: REFRESH_MS },
  );

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
          Candidats puzzles
        </h1>
        <p className="text-sm text-muted-foreground">
          File d’attente et titres déjà calés (données mock — branchement éditorial / planning à
          venir).
        </p>
      </header>

      <PuzzlesSubNav />

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-medium">File</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && !data ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-md" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          ) : data ? (
            <ul className="divide-y divide-border rounded-md border border-border">
              {data.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 px-3 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium text-foreground">{item.movieTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      Difficulté prédite {formatPercent(item.predictedDifficulty, 0)}
                      {item.targetDate ? (
                        <>
                          {" "}
                          · cible{" "}
                          <span className="font-mono tabular-nums">{item.targetDate}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <Badge variant={item.status === "scheduled" ? "default" : "secondary"}>
                    {item.status === "scheduled" ? "Planifié" : "En file"}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
