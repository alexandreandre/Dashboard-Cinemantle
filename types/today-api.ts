export type TodayLiveData = {
  onlinePlayers: number;
  attemptsToday: number;
  resolutionRatePct: number;
  medianAttempts: number;
  attemptsByHour: { hour: number; count: number }[];
  predictedPeakHour: number;
  heatmap: {
    countries: string[];
    values: number[][];
  };
};

export type TodayAttemptsData = {
  buckets: { label: string; count: number }[];
  median: number;
  /** Libellé du bucket où tombe la médiane (axe X Recharts). */
  medianBucketLabel: string;
};

export type TodayFirstGuessItem = {
  rank: number;
  title: string;
  count: number;
};

export type TodayFirstGuessesData = {
  items: TodayFirstGuessItem[];
};

export type InsightSeverity = "info" | "success" | "warning" | "critical";

export type Insight = {
  severity: InsightSeverity;
  title: string;
  description: string;
  metric?: { value: number; delta: number };
  action?: { label: string; href: string };
};

export type InsightsPageData = {
  insights: Insight[];
};
