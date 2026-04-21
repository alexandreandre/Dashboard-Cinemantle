"use client";

import useSWR from "swr";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { PlayersSubNav } from "@/components/players/players-sub-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApiData } from "@/lib/fetch-api";
import { formatCompactNumber } from "@/lib/format-numbers";
import type { PlayersSegmentsData } from "@/types/players-api";

const REFRESH_MS = 30_000;
const COLORS = ["#3b82f6", "#f59e0b", "#10b981"];

export function PlayersSegmentsView() {
  const { data, error, isLoading } = useSWR(
    "/api/players/segments",
    fetchApiData<PlayersSegmentsData>,
    { refreshInterval: REFRESH_MS },
  );

  const pieData =
    data?.slices.map((s) => ({ name: s.label, value: s.count, key: s.key })) ?? [];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
          Segments
        </h1>
        <p className="text-sm text-muted-foreground">
          Répartition Casual / Hardcore / Explorer et métriques comparées.
        </p>
      </header>
      <PlayersSubNav />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base font-medium">Répartition</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading && !data ? (
              <Skeleton className="mx-auto h-64 w-64 rounded-full" />
            ) : error ? (
              <p className="text-sm text-destructive">{(error as Error).message}</p>
            ) : data ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={2}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={pieData[i]?.key ?? i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v) => formatCompactNumber(Number(v))}
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid hsl(var(--border))",
                        background: "hsl(var(--card))",
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base font-medium">Comparatif</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading && !data ? (
              <Skeleton className="h-64 w-full" />
            ) : error ? (
              <p className="text-sm text-destructive">{(error as Error).message}</p>
            ) : data ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[320px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-2 font-medium">Métrique</th>
                      <th className="py-2 pr-2 font-medium text-blue-600 dark:text-blue-400">
                        Casual
                      </th>
                      <th className="py-2 pr-2 font-medium text-amber-600 dark:text-amber-400">
                        Hardcore
                      </th>
                      <th className="py-2 font-medium text-emerald-600 dark:text-emerald-400">
                        Explorer
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.comparison.map((row) => (
                      <tr key={row.metric} className="border-b border-border/80 last:border-0">
                        <td className="py-2 pr-2 text-muted-foreground">{row.metric}</td>
                        <td className="py-2 pr-2 font-mono tabular-nums">
                          {formatCompactNumber(row.casual)}
                        </td>
                        <td className="py-2 pr-2 font-mono tabular-nums">
                          {formatCompactNumber(row.hardcore)}
                        </td>
                        <td className="py-2 font-mono tabular-nums">
                          {formatCompactNumber(row.explorer)}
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
    </div>
  );
}
