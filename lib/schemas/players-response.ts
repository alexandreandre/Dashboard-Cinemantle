import { z } from "zod";

const deltas = z.object({
  dau: z.number(),
  wau: z.number(),
  mau: z.number(),
  stickinessPct: z.number(),
  newUsers24h: z.number(),
  returningRatePct: z.number(),
  avgSessionMinutes: z.number(),
  churnD7Pct: z.number(),
});

export const playersOverviewDataSchema = z.object({
  dau: z.number().nonnegative(),
  wau: z.number().nonnegative(),
  mau: z.number().nonnegative(),
  stickinessPct: z.number().min(0).max(100),
  newUsers24h: z.number().nonnegative(),
  returningRatePct: z.number().min(0).max(100),
  avgSessionMinutes: z.number().nonnegative(),
  churnD7Pct: z.number().min(0).max(100),
  deltas,
});

const cohortRow = z.object({
  cohortLabel: z.string(),
  cells: z.array(z.number().min(0).max(100).nullable()).length(31),
});

export const playersRetentionDataSchema = z.object({
  cohorts: z.array(cohortRow).min(1),
});

export const playersStreaksDataSchema = z.object({
  distribution: z.array(
    z.object({
      label: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  leaderboard: z.array(
    z.object({
      rank: z.number().int().positive(),
      displayName: z.string(),
      streak: z.number().int().nonnegative(),
    }),
  ),
});

export const playersFunnelDataSchema = z.object({
  steps: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
});

export const playersSegmentsDataSchema = z.object({
  slices: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  comparison: z.array(
    z.object({
      metric: z.string(),
      casual: z.number(),
      hardcore: z.number(),
      explorer: z.number(),
    }),
  ),
});
