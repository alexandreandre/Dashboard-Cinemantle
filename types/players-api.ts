export type PlayersOverviewData = {
  dau: number;
  wau: number;
  mau: number;
  /** DAU / MAU × 100 */
  stickinessPct: number;
  newUsers24h: number;
  returningRatePct: number;
  avgSessionMinutes: number;
  churnD7Pct: number;
  deltas: {
    dau: number;
    wau: number;
    mau: number;
    stickinessPct: number;
    newUsers24h: number;
    returningRatePct: number;
    avgSessionMinutes: number;
    churnD7Pct: number;
  };
};

export type RetentionCohortRow = {
  cohortLabel: string;
  /** D0 … D30, pourcentage ou null si non observable */
  cells: (number | null)[];
};

export type PlayersRetentionData = {
  cohorts: RetentionCohortRow[];
};

export type StreakDistributionBin = {
  label: string;
  count: number;
};

export type StreakLeaderRow = {
  rank: number;
  displayName: string;
  streak: number;
};

export type PlayersStreaksData = {
  distribution: StreakDistributionBin[];
  leaderboard: StreakLeaderRow[];
};

export type FunnelStep = {
  id: string;
  label: string;
  count: number;
};

export type PlayersFunnelData = {
  steps: FunnelStep[];
};

export type SegmentSlice = {
  key: string;
  label: string;
  count: number;
};

export type SegmentMetricRow = {
  metric: string;
  casual: number;
  hardcore: number;
  explorer: number;
};

export type PlayersSegmentsData = {
  slices: SegmentSlice[];
  comparison: SegmentMetricRow[];
};
