"use client";

import useSWR from "swr";
import { FunnelVertical } from "@/components/charts/funnel-vertical";
import { PlayersSubNav } from "@/components/players/players-sub-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import type { PlayersFunnelData } from "@/types/players-api";

const REFRESH_MS = 30_000;

export function PlayersFunnelView() {
  const { data, error, isLoading } = useSWR(
    "/api/players/funnel",
    fetchApiData<PlayersFunnelData>,
    { refreshInterval: REFRESH_MS },
  );

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
          Funnel quotidien
        </h1>
        <p className="text-sm text-muted-foreground">
          Visite → premier essai → 5+ essais → résolu → partagé (volumes du jour).
        </p>
      </header>
      <PlayersSubNav />
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-medium">Entonnoir</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && !data ? (
            <Skeleton className="h-72 w-full max-w-md mx-auto" />
          ) : error ? (
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          ) : data ? (
            <FunnelVertical steps={data.steps} />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
