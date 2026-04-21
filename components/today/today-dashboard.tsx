"use client";

import { useEffect, useMemo, useRef } from "react";
import useSWR from "swr";
import { DistributionChart } from "@/components/charts/distribution";
import { Heatmap24h } from "@/components/charts/heatmap-24h";
import { TimeSeriesChart } from "@/components/charts/time-series";
import { InsightBanner } from "@/components/insights/insight-banner";
import { LiveCounter } from "@/components/live/live-counter";
import { PulseDot } from "@/components/live/pulse-dot";
import { KpiCard } from "@/components/metrics/kpi-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import { formatCompactNumber, formatPercent } from "@/lib/format-numbers";
import type {
  InsightsPageData,
  TodayAttemptsData,
  TodayFirstGuessesData,
  TodayLiveData,
} from "@/types/today-api";

const REFRESH_MS = 15_000;

export function TodayDashboard() {
  const prevOnline = useRef<number | undefined>(undefined);
  const prevAttempts = useRef<number | undefined>(undefined);

  const { data: live, error: liveErr, isLoading: liveLoading } = useSWR(
    "/api/today/live",
    fetchApiData<TodayLiveData>,
    { refreshInterval: REFRESH_MS },
  );

  const { data: attempts, error: attErr, isLoading: attLoading } = useSWR(
    "/api/today/attempts",
    fetchApiData<TodayAttemptsData>,
    { refreshInterval: REFRESH_MS },
  );

  const { data: firstGuesses, error: fgErr, isLoading: fgLoading } = useSWR(
    "/api/today/first-guesses",
    fetchApiData<TodayFirstGuessesData>,
    { refreshInterval: REFRESH_MS },
  );

  const { data: insightsPayload, error: insErr, isLoading: insLoading } = useSWR(
    "/api/insights?page=today",
    fetchApiData<InsightsPageData>,
    { refreshInterval: REFRESH_MS },
  );

  useEffect(() => {
    if (live) prevOnline.current = live.onlinePlayers;
  }, [live]);

  useEffect(() => {
    if (live) prevAttempts.current = live.attemptsToday;
  }, [live]);

  const onlineDeltaPct = useMemo(() => {
    if (!live || prevOnline.current === undefined) return undefined;
    const p = prevOnline.current;
    if (p === 0) return undefined;
    return ((live.onlinePlayers - p) / p) * 100;
  }, [live]);

  const attemptsDeltaPct = useMemo(() => {
    if (!live || prevAttempts.current === undefined) return undefined;
    const p = prevAttempts.current;
    if (p === 0) return undefined;
    return ((live.attemptsToday - p) / p) * 100;
  }, [live]);

  const sparkAttempts = useMemo(
    () => live?.attemptsByHour.map((h) => h.count) ?? [],
    [live],
  );

  const dateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date()),
    [],
  );

  const loading = liveLoading && !live;

  return (
    <div className="space-y-6">
      {insLoading && !insightsPayload ? (
        <Skeleton className="h-24 w-full rounded-lg" />
      ) : insErr ? (
        <ErrorLine message={(insErr as Error).message} />
      ) : (
        <InsightBanner insights={insightsPayload?.insights ?? []} />
      )}

      <section className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl tracking-tight text-foreground sm:text-5xl">
            Today
          </h1>
          <p className="mt-1 text-sm capitalize text-muted-foreground">{dateLabel}</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <PulseDot />
          <span className="uppercase tracking-wider">Live</span>
          <span className="font-mono tabular-nums text-muted-foreground/80">
            rafraîchissement 15 s
          </span>
        </div>
      </section>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : liveErr ? (
        <ErrorLine message={(liveErr as Error).message} />
      ) : live ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Joueurs en ligne"
            value={
              <LiveCounter
                value={live.onlinePlayers}
                format={formatCompactNumber}
                className="font-mono text-2xl font-semibold tabular-nums"
              />
            }
            deltaPct={onlineDeltaPct}
            sparkline={sparkAttempts.slice(-14)}
          />
          <KpiCard
            title="Tentatives aujourd’hui"
            value={
              <LiveCounter
                value={live.attemptsToday}
                format={formatCompactNumber}
                className="font-mono text-2xl font-semibold tabular-nums"
              />
            }
            deltaPct={attemptsDeltaPct}
            sparkline={sparkAttempts}
          />
          <KpiCard
            title="Taux de résolution"
            value={
              <span className="font-mono text-2xl font-semibold tabular-nums">
                {formatPercent(live.resolutionRatePct)}
              </span>
            }
            subtitle="Part des parties résolues (jour UTC)"
            deltaPct={1.8}
          />
          <KpiCard
            title="Essais médians"
            value={
              <span className="font-mono text-2xl font-semibold tabular-nums">
                {live.medianAttempts.toFixed(0)}
              </span>
            }
            subtitle="Sur les parties terminées"
            deltaPct={-0.6}
            deltaInvert
          />
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="border-border bg-card xl:col-span-8">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium">
              Tentatives par heure (24 h)
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Volume agrégé ; pic prédit d’après la courbe type.
            </p>
          </CardHeader>
          <CardContent>
            {liveLoading && !live ? (
              <Skeleton className="h-72 w-full" />
            ) : liveErr ? (
              <ErrorLine message={(liveErr as Error).message} />
            ) : live ? (
              <TimeSeriesChart
                data={live.attemptsByHour}
                peakHour={live.predictedPeakHour}
              />
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-border bg-card xl:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium">
              Distribution des essais
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Répartition du nombre de tentatives par partie (jour en cours).
            </p>
          </CardHeader>
          <CardContent>
            {attLoading && !attempts ? (
              <Skeleton className="h-72 w-full" />
            ) : attErr ? (
              <ErrorLine message={(attErr as Error).message} />
            ) : attempts ? (
              <DistributionChart
                buckets={attempts.buckets}
                medianText={`Médiane : ${attempts.median.toFixed(0)} essais`}
              />
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium">
              Top 10 premiers films tentés
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Titres les plus souvent joués comme premier essai aujourd’hui.
            </p>
          </CardHeader>
          <CardContent>
            {fgLoading && !firstGuesses ? (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            ) : fgErr ? (
              <ErrorLine message={(fgErr as Error).message} />
            ) : firstGuesses ? (
              <ol className="space-y-2">
                {firstGuesses.items.map((row) => (
                  <li
                    key={row.rank}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-background/60 px-3 py-2 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {row.rank}
                      </span>
                      <span className="truncate font-medium">{row.title}</span>
                    </span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                      {formatCompactNumber(row.count)}
                    </span>
                  </li>
                ))}
              </ol>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium">
              Activité par heure et pays
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Top 5 pays (volumes relatifs, données agrégées).
            </p>
          </CardHeader>
          <CardContent>
            {liveLoading && !live ? (
              <Skeleton className="h-56 w-full" />
            ) : liveErr ? (
              <ErrorLine message={(liveErr as Error).message} />
            ) : live ? (
              <Heatmap24h
                countries={live.heatmap.countries}
                values={live.heatmap.values}
              />
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ErrorLine({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
}
