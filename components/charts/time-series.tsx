"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Point = { hour: number; count: number };

export function TimeSeriesChart({
  data,
  peakHour,
}: {
  data: Point[];
  peakHour: number;
}) {
  const chartData = data.map((p) => ({
    label: `${p.hour}h`,
    count: p.count,
    hour: p.hour,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10 }}
            interval={3}
            stroke="hsl(var(--muted-foreground))"
          />
          <YAxis tick={{ fontSize: 10 }} width={36} stroke="hsl(var(--muted-foreground))" />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid hsl(var(--border))",
              background: "hsl(var(--card))",
              fontSize: 12,
            }}
            formatter={(v) => [Number(v), "Tentatives"]}
          />
          <ReferenceLine
            x={`${peakHour}h`}
            stroke="#f59e0b"
            strokeDasharray="4 4"
            label={{
              value: "Pic prédit",
              position: "top",
              fill: "#f59e0b",
              fontSize: 11,
            }}
          />
          <Line
            type="monotone"
            dataKey="count"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
