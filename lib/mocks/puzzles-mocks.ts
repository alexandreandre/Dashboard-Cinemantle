import type {
  HeatmapYearData,
  PuzzleDetailData,
  PuzzlesCandidatesData,
  PuzzlesListData,
} from "@/types/puzzles-api";

const TITLES = [
  "Mulholland Drive",
  "Stalker",
  "Synecdoche, New York",
  "Persona",
  "The Holy Mountain",
  "Under the Skin",
  "Eraserhead",
  "The Lighthouse",
  "Memento",
  "Primer",
];

function hashDay(iso: string): number {
  let h = 0;
  for (let i = 0; i < iso.length; i += 1) h = (h * 31 + iso.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function titleForDay(iso: string): string {
  return TITLES[hashDay(iso) % TITLES.length] ?? "Film inconnu";
}

function difficultyForDay(iso: string, year: number): number {
  const h = hashDay(iso + year);
  return 18 + (h % 72);
}

export function mockPuzzlesList(year: number): PuzzlesListData {
  const items: PuzzlesListData["items"] = [];
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year, 11, 31));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    if (d > today) break;
    const iso = d.toISOString().slice(0, 10);
    items.push({
      date: iso,
      movieTitle: titleForDay(iso),
      difficulty: difficultyForDay(iso, year),
    });
  }
  return { year, items };
}

export function mockHeatmapYear(year: number): HeatmapYearData {
  const cells: HeatmapYearData["cells"] = [];
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year, 11, 31));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    if (d > today) {
      cells.push({ date: iso, difficulty: null });
    } else {
      cells.push({ date: iso, difficulty: difficultyForDay(iso, year) });
    }
  }
  return { year, cells };
}

export function mockPuzzleDetail(date: string): PuzzleDetailData {
  return {
    date,
    movieTitle: titleForDay(date),
    year: Number.parseInt(date.slice(0, 4), 10) || null,
    resolutionRatePct: 32 + (hashDay(date) % 40),
    medianAttempts: 11 + (hashDay(date) % 18),
    rageQuitRatePct: 4 + (hashDay(date) % 12),
    topGuesses: [
      { title: "Inception", count: 820 },
      { title: "Interstellar", count: 640 },
      { title: "Blade Runner 2049", count: 510 },
      { title: "Arrival", count: 480 },
      { title: "The Matrix", count: 390 },
      { title: "Dune", count: 360 },
      { title: "Tenet", count: 310 },
      { title: "Looper", count: 280 },
    ],
    semanticCurve: Array.from({ length: 21 }, (_, i) => {
      const similarity = i * 5;
      const cumulativePct = Math.min(100, 6 + i * 4.2 + (hashDay(date) % 7));
      return { similarity, cumulativePct };
    }),
  };
}

export function mockPuzzlesCandidates(): PuzzlesCandidatesData {
  return {
    items: [
      {
        id: "c1",
        movieTitle: "Sátántangó",
        predictedDifficulty: 88,
        status: "queued",
        targetDate: null,
      },
      {
        id: "c2",
        movieTitle: "La Jetée",
        predictedDifficulty: 52,
        status: "scheduled",
        targetDate: "2026-05-02",
      },
      {
        id: "c3",
        movieTitle: "Dogville",
        predictedDifficulty: 71,
        status: "queued",
        targetDate: null,
      },
    ],
  };
}
