import { z } from "zod";

const hourPoint = z.object({
  hour: z.number().int().min(0).max(23),
  count: z.number(),
});

export const todayLiveDataSchema = z.object({
  onlinePlayers: z.number().int().nonnegative(),
  attemptsToday: z.number().int().nonnegative(),
  resolutionRatePct: z.number().min(0).max(100),
  medianAttempts: z.number().positive(),
  attemptsByHour: z.array(hourPoint).length(24),
  predictedPeakHour: z.number().int().min(0).max(23),
  heatmap: z.object({
    countries: z.array(z.string()).min(1),
    values: z.array(z.array(z.number().int().nonnegative())),
  }),
});

export const todayAttemptsDataSchema = z.object({
  buckets: z.array(
    z.object({
      label: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  median: z.number().positive(),
  medianBucketLabel: z.string(),
});

export const todayFirstGuessesDataSchema = z.object({
  items: z.array(
    z.object({
      rank: z.number().int().positive(),
      title: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
});

export const insightSchema = z.object({
  severity: z.enum(["info", "success", "warning", "critical"]),
  title: z.string(),
  description: z.string(),
  metric: z
    .object({
      value: z.number(),
      delta: z.number(),
    })
    .optional(),
  action: z
    .object({
      label: z.string(),
      href: z.string(),
    })
    .optional(),
});

export const insightsPageDataSchema = z.object({
  insights: z.array(insightSchema),
});
