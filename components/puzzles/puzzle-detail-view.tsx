"use client";

import useSWR from "swr";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PuzzlesSubNav } from "@/components/puzzles/puzzles-sub-nav";
import { KpiCard } from "@/components/metrics/kpi-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import { formatPercent } from "@/lib/format-numbers";
import type { PuzzleDetailData } from "@/types/puzzles-api";

const REFRESH_MS = 30_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function PuzzleDetailView({ date }: { date: string }) {
  const valid = ISO.test(date);
  const key = valid ? `/api/puzzles/${encodeURIComponent(date)}` : null;

  const { data, error, isLoading } = useSWR(
    key,
    fetchApiData<PuzzleDetailData>,
    { refreshInterval: REFRESH_MS },
  );

  if (!valid) {
    return (
      <div className="space-y-6">
        <header className="space-y-1">
          <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
            Date invalide
          </h1>
          <p className="text-sm text-muted-foreground">
            Attendu un identifiant <span className="font-mono">YYYY-MM-DD</span>, reçu{" "}
            <span className="font-mono">{date}</span>.
          </p>
        </header>
        <PuzzlesSubNav />
      </div>
    );
  }

  const barData =
    data?.topGuesses.map((g) => ({
      title: g.title.length > 22 ? `${g.title.slice(0, 20)}…` : g.title,
      fullTitle: g.title,
      count: g.count,
    })) ?? [];

  const curveData =
    data?.semanticCurve.map((p) => ({
      similarity: p.similarity,
      cumulativePct: p.cumulativePct,
    })) ?? [];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
          {data?.movieTitle ?? `Puzzle du ${date}`}
        </h1>
        <p className="text-sm text-muted-foreground">
          Fiche puzzle <span className="font-mono tabular-nums">{date}</span>
          {data?.year != null ? (
            <>
              {" "}
              · année <span className="tabular-nums">{data.year}</span>
            </>
          ) : null}
        </p>
      </header>

      <PuzzlesSubNav />

      {isLoading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {(error as Error).message}
        </p>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard title="Taux de résolution" value={formatPercent(data.resolutionRatePct)} />
            <KpiCard title="Tentatives médianes" value={data.medianAttempts.toFixed(0)} />
            <KpiCard
              title="Abandon (rage quit)"
              value={formatPercent(data.rageQuitRatePct)}
              deltaInvert
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-base font-medium">Top titres devinés</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={barData}
                      layout="vertical"
                      margin={{ top: 4, right: 12, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis type="number" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis
                        type="category"
                        dataKey="title"
                        width={108}
                        tick={{ fontSize: 10 }}
                        stroke="hsl(var(--muted-foreground))"
                      />
                      <Tooltip
                        formatter={(v) => [Number(v), "mentions"]}
                        labelFormatter={(_, payload) => {
                          const p = payload?.[0]?.payload as { fullTitle?: string } | undefined;
                          return p?.fullTitle ?? "";
                        }}
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid hsl(var(--border))",
                          background: "hsl(var(--card))",
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-base font-medium">
                  Courbe sémantique (médiane)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={curveData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis
                        dataKey="similarity"
                        tick={{ fontSize: 10 }}
                        stroke="hsl(var(--muted-foreground))"
                        label={{ value: "Similarité", position: "insideBottom", offset: -4, fontSize: 10 }}
                      />
                      <YAxis
                        tick={{ fontSize: 10 }}
                        width={40}
                        stroke="hsl(var(--muted-foreground))"
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}`}
                      />
                      <Tooltip
                        formatter={(v) => [formatPercent(Number(v), 1), "joueurs"]}
                        labelFormatter={(sim) => `Similarité ≥ ${sim}`}
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid hsl(var(--border))",
                          background: "hsl(var(--card))",
                          fontSize: 12,
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="cumulativePct"
                        stroke="#22c55e"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
