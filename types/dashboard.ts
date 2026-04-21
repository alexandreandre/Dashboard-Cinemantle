import type { protos } from "@google-cloud/monitoring";

export type TimeRangeKey = "30m" | "1h" | "6h" | "24h" | "7d";

export interface ChartPoint {
  t: string;
  v: number;
}

export interface MetricsSnapshot {
  fetchedAt: string;
  requestsPerSecond: number;
  requestsTotalWindow: number;
  latencyMs: { p50: number; p95: number; p99: number };
  activeInstances: number;
  maxConcurrency: number | null;
  coldStartCount: number;
  coldStartRatePercent: number;
  cpuUtilizationPercent: number;
  memoryUtilizationPercent: number;
  rate4xxPercent: number;
  rate5xxPercent: number;
  /** Courbes 30 dernières minutes pour le panneau temps réel */
  latencySeries30m: ChartPoint[];
  /** Sparkline coût (USD cumulé aujourd'hui, points horaires) */
  costSparklineToday: ChartPoint[];
}

export interface SeriesBundle {
  range: TimeRangeKey;
  requestVolume: ChartPoint[];
  latencyP99: ChartPoint[];
  errorRatePercent: ChartPoint[];
  instanceCount: ChartPoint[];
}

export interface RevisionSummary {
  name: string;
  trafficPercent: number;
  p99LatencyMs: number;
  errorRatePercent: number;
  coldStarts: number;
}

export interface HeatmapCell {
  dayIndex: number;
  hour: number;
  count: number;
}

export interface GeoCountry {
  code: string;
  name: string;
  /** Libellé Natural Earth (world-atlas) pour la choroplèthe. */
  mapName: string;
  count: number;
}

/** Agrégation par ville (coordonnées pour marqueurs carte). */
export interface GeoCityPoint {
  city: string;
  countryCode: string;
  country: string;
  lat: number;
  lon: number;
  count: number;
}

export interface LogLinePayload {
  id: string;
  timestamp: string;
  severity: string;
  text: string;
  /** JSON brut pour recherche */
  rawSearch: string;
}

export type MonitoringTimeSeries = protos.google.monitoring.v3.ITimeSeries;

export interface AlertRuleStored {
  id: string;
  metric:
    | "p99_ms"
    | "p95_ms"
    | "error_5xx_pct"
    | "error_4xx_pct"
    | "instances"
    | "rps";
  operator: "gt" | "lt";
  threshold: number;
}

export interface IncidentRecord {
  id: string;
  startTime: string;
  type: "error_spike" | "latency_spike" | "instances_zero";
  severity: "warning" | "critical";
  description: string;
  windowStart: string;
  windowEnd: string;
}

export interface LoadTestOverlay {
  start: string;
  end: string;
}

/** Vue « analytics » dérivée des métriques Cloud Run + échantillon logs (IPs). */
export interface TrafficEngagementPayload {
  currentOnlineApprox: number;
  currentWindowMinutes: number;
  sevenDay: {
    pageviews: number;
    visitorsUniqueIpApprox: number;
    visitorsFromLogsCapped: boolean;
    visitorsLogsEntriesScanned: number;
    viewsPerVisit: number;
    visitDurationProxyLabel: string;
    bounceTechnicalPercent: number;
    avgLatencyP50Ms: number;
    daily: { label: string; pageviews: number }[];
  };
}
