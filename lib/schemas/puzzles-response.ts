import { z } from "zod";

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const puzzleListItem = z.object({
  date: isoDate,
  movieTitle: z.string().min(1),
  difficulty: z.number().min(0).max(100),
});

export const puzzlesListDataSchema = z.object({
  year: z.number().int(),
  items: z.array(puzzleListItem),
});

const heatmapCell = z.object({
  date: isoDate,
  difficulty: z.number().min(0).max(100).nullable(),
});

export const heatmapYearDataSchema = z.object({
  year: z.number().int(),
  cells: z.array(heatmapCell),
});

export const puzzleDetailDataSchema = z.object({
  date: isoDate,
  movieTitle: z.string().min(1),
  year: z.number().int().nullable(),
  resolutionRatePct: z.number().min(0).max(100),
  medianAttempts: z.number().positive(),
  rageQuitRatePct: z.number().min(0).max(100),
  topGuesses: z.array(
    z.object({
      title: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  semanticCurve: z.array(
    z.object({
      similarity: z.number().min(0).max(100),
      cumulativePct: z.number().min(0).max(100),
    }),
  ),
});

const candidate = z.object({
  id: z.string().min(1),
  movieTitle: z.string().min(1),
  predictedDifficulty: z.number().min(0).max(100),
  status: z.enum(["queued", "scheduled"]),
  targetDate: isoDate.nullable(),
});

export const puzzlesCandidatesDataSchema = z.object({
  items: z.array(candidate),
});
