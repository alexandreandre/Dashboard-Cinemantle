"use client";

import useSWR from "swr";
import { RetentionGrid } from "@/components/charts/retention-grid";
import { PlayersSubNav } from "@/components/players/players-sub-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import type { PlayersRetentionData } from "@/types/players-api";

const REFRESH_MS = 30_000;

export function PlayersRetentionView() {
  const { data, error, isLoading } = useSWR(
    "/api/players/retention",
    fetchApiData<PlayersRetentionData>,
    { refreshInterval: REFRESH_MS },
  );

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
          Rétention
        </h1>
        <p className="text-sm text-muted-foreground">
          Cohortes hebdomadaires, colonnes D0 à D30 (pourcentages arrondis).
        </p>
      </header>
      <PlayersSubNav />
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-medium">Grille cohortes</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && !data ? (
            <Skeleton className="h-80 w-full" />
          ) : error ? (
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          ) : data ? (
            <RetentionGrid cohorts={data.cohorts} />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
