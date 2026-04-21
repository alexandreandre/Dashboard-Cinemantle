"use client";

import Link from "next/link";
import type { Insight } from "@/types/today-api";
import { cn } from "@/lib/utils";

const severityStyles: Record<
  Insight["severity"],
  { bar: string; title: string }
> = {
  info: {
    bar: "border-l-sky-500",
    title: "text-sky-600 dark:text-sky-400",
  },
  success: {
    bar: "border-l-emerald-500",
    title: "text-emerald-600 dark:text-emerald-400",
  },
  warning: {
    bar: "border-l-amber-500",
    title: "text-amber-700 dark:text-amber-400",
  },
  critical: {
    bar: "border-l-red-500",
    title: "text-red-600 dark:text-red-400",
  },
};

export function InsightBanner({ insights }: { insights: Insight[] }) {
  if (!insights.length) return null;

  return (
    <div className="space-y-3">
      {insights.map((ins, i) => {
        const s = severityStyles[ins.severity];
        return (
          <div
            key={`${ins.title}-${i}`}
            className={cn(
              "rounded-lg border border-border bg-card px-4 py-3 border-l-4",
              s.bar,
            )}
          >
            <p className={cn("text-sm font-medium", s.title)}>{ins.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {ins.description}
            </p>
            {ins.metric ? (
              <p className="mt-2 font-mono text-xs tabular-nums text-muted-foreground">
                Valeur {ins.metric.value.toFixed(1)}
                {ins.metric.delta !== 0 ? (
                  <span
                    className={cn(
                      "ml-2",
                      ins.metric.delta > 0 ? "text-emerald-500" : "text-red-500",
                    )}
                  >
                    {ins.metric.delta > 0 ? "+" : ""}
                    {ins.metric.delta.toFixed(1)}
                  </span>
                ) : null}
              </p>
            ) : null}
            {ins.action ? (
              <Link
                href={ins.action.href}
                className="mt-2 inline-block text-xs font-medium text-foreground underline-offset-4 hover:underline"
              >
                {ins.action.label}
              </Link>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
