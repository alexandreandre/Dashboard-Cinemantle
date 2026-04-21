"use client";

import useSWR from "swr";
import { KpiCard } from "@/components/metrics/kpi-card";
import { PlayersSubNav } from "@/components/players/players-sub-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import { formatCompactNumber, formatPercent } from "@/lib/format-numbers";
import type { PlayersOverviewData } from "@/types/players-api";

const REFRESH_MS = 30_000;

const KPI_DEF: {
  key: keyof Omit<PlayersOverviewData, "deltas">;
  title: string;
  format: "compact" | "percent" | "minutes";
  invertDelta?: boolean;
}[] = [
  { key: "dau", title: "DAU", format: "compact" },
  { key: "wau", title: "WAU", format: "compact" },
  { key: "mau", title: "MAU", format: "compact" },
  { key: "stickinessPct", title: "Stickiness DAU / MAU", format: "percent" },
  { key: "newUsers24h", title: "Nouveaux (24 h)", format: "compact" },
  { key: "returningRatePct", title: "Taux de retour", format: "percent" },
  { key: "avgSessionMinutes", title: "Session moy.", format: "minutes" },
  { key: "churnD7Pct", title: "Churn D7", format: "percent", invertDelta: true },
];

function formatValue(
  def: (typeof KPI_DEF)[number],
  data: PlayersOverviewData,
): string {
  const v = data[def.key];
  if (typeof v !== "number") return "—";
  switch (def.format) {
    case "percent":
      return formatPercent(v);
    case "minutes":
      return `${v.toFixed(1)} min`;
    default:
      return formatCompactNumber(v);
  }
}

export function PlayersOverview() {
  const { data, error, isLoading } = useSWR(
    "/api/players/overview",
    fetchApiData<PlayersOverviewData>,
    { refreshInterval: REFRESH_MS },
  );

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
          Joueurs
        </h1>
        <p className="text-sm text-muted-foreground">
          Vue d’ensemble : volumétrie, engagement et santé de la base.
        </p>
      </header>

      <PlayersSubNav />

      {isLoading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {(error as Error).message}
        </p>
      ) : data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {KPI_DEF.map((def) => (
            <KpiCard
              key={def.key}
              title={def.title}
              value={formatValue(def, data)}
              deltaPct={data.deltas[def.key]}
              deltaInvert={def.invertDelta}
            />
          ))}
        </div>
      ) : null}

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-medium">Lecture rapide</CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          Les métriques sont rafraîchies toutes les 30 secondes. Les segments détaillés
          (rétention, streaks, funnel) sont disponibles dans les onglets ci-dessus.
        </CardContent>
      </Card>
    </div>
  );
}
