import {
  mockHeatmapYear,
  mockPuzzleDetail,
  mockPuzzlesCandidates,
  mockPuzzlesList,
} from "@/lib/mocks/puzzles-mocks";
import type {
  HeatmapYearData,
  PuzzleDetailData,
  PuzzlesCandidatesData,
  PuzzlesListData,
} from "@/types/puzzles-api";

export async function resolvePuzzlesList(year: number): Promise<PuzzlesListData> {
  return mockPuzzlesList(year);
}

export async function resolveHeatmapYear(year: number): Promise<HeatmapYearData> {
  return mockHeatmapYear(year);
}

export async function resolvePuzzleDetail(date: string): Promise<PuzzleDetailData> {
  return mockPuzzleDetail(date);
}

export async function resolvePuzzlesCandidates(): Promise<PuzzlesCandidatesData> {
  return mockPuzzlesCandidates();
}
