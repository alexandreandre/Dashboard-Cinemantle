export type PuzzleListItem = {
  date: string;
  movieTitle: string;
  /** 0 = très facile, 100 = très dur */
  difficulty: number;
};

export type PuzzlesListData = {
  year: number;
  items: PuzzleListItem[];
};

export type HeatmapYearCell = {
  date: string;
  difficulty: number | null;
};

export type HeatmapYearData = {
  year: number;
  cells: HeatmapYearCell[];
};

export type PuzzleDetailData = {
  date: string;
  movieTitle: string;
  year: number | null;
  resolutionRatePct: number;
  medianAttempts: number;
  rageQuitRatePct: number;
  topGuesses: { title: string; count: number }[];
  /** Courbe sémantique médiane : similarité → % joueurs ayant atteint au moins ce score */
  semanticCurve: { similarity: number; cumulativePct: number }[];
};

export type PuzzleCandidate = {
  id: string;
  movieTitle: string;
  predictedDifficulty: number;
  status: "queued" | "scheduled";
  targetDate: string | null;
};

export type PuzzlesCandidatesData = {
  items: PuzzleCandidate[];
};
