"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type KpiCardProps = {
  title: string;
  value: ReactNode;
  subtitle?: string;
  deltaPct?: number;
  /** Si vrai, une hausse du delta est mauvaise (ex. erreurs). */
  deltaInvert?: boolean;
  sparkline?: number[];
};

export function KpiCard({
  title,
  value,
  subtitle,
  deltaPct,
  deltaInvert,
  sparkline,
}: KpiCardProps) {
  const hasDelta = deltaPct !== undefined && Number.isFinite(deltaPct);
  const positive = hasDelta ? (deltaInvert ? deltaPct! < 0 : deltaPct! > 0) : null;
  const deltaClass =
    positive === null
      ? "text-muted-foreground"
      : positive
        ? "text-emerald-500"
        : "text-red-500";

  const sparkData = (sparkline ?? []).map((v, i) => ({ i, v }));

  return (
    <Card className="border-border bg-card">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {hasDelta ? (
          <span
            className={cn(
              "font-mono text-xs tabular-nums",
              deltaClass,
            )}
          >
            {deltaPct! > 0 ? "+" : ""}
            {deltaPct!.toFixed(1)} %
          </span>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-1">
        <div className="text-2xl font-semibold tracking-tight text-card-foreground">
          {typeof value === "string" || typeof value === "number" ? (
            <span className="font-mono tabular-nums">{value}</span>
          ) : (
            value
          )}
        </div>
        {subtitle ? (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        ) : null}
        {sparkData.length > 1 ? (
          <div className="h-10 pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkData}>
                <YAxis hide domain={["dataMin", "dataMax"]} />
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke="#f59e0b"
                  fill="rgba(245, 158, 11, 0.12)"
                  strokeWidth={1}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
