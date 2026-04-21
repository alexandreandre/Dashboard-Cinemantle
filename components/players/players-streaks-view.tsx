"use client";

import useSWR from "swr";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PlayersSubNav } from "@/components/players/players-sub-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import { formatCompactNumber } from "@/lib/format-numbers";
import type { PlayersStreaksData } from "@/types/players-api";

const REFRESH_MS = 30_000;

export function PlayersStreaksView() {
  const { data, error, isLoading } = useSWR(
    "/api/players/streaks",
    fetchApiData<PlayersStreaksData>,
    { refreshInterval: REFRESH_MS },
  );

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
          Streaks
        </h1>
        <p className="text-sm text-muted-foreground">
          Distribution des séries et classement anonymisé (top 100).
        </p>
      </header>
      <PlayersSubNav />

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-medium">Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && !data ? (
            <Skeleton className="h-64 w-full" />
          ) : error ? (
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          ) : data ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.distribution} margin={{ left: 0, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} width={40} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-medium">Top 100 streakers</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && !data ? (
            <Skeleton className="h-96 w-full" />
          ) : error ? (
            <p className="text-sm text-destructive">{(error as Error).message}</p>
          ) : data ? (
            <ScrollArea className="h-[min(28rem,60vh)] rounded-md border border-border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card">
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="px-3 py-2 font-medium">#</th>
                    <th className="px-3 py-2 font-medium">Joueur</th>
                    <th className="px-3 py-2 font-medium text-right">Streak</th>
                  </tr>
                </thead>
                <tbody>
                  {data.leaderboard.map((row) => (
                    <tr key={row.rank} className="border-b border-border/80 last:border-0">
                      <td className="px-3 py-2 font-mono text-xs tabular-nums text-muted-foreground">
                        {row.rank}
                      </td>
                      <td className="px-3 py-2 font-medium">{row.displayName}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {formatCompactNumber(row.streak)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
