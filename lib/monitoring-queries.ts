import { MetricServiceClient, protos } from "@google-cloud/monitoring";
import { getLoggingClient } from "@/lib/gcp";
import type { GcpEnv } from "@/lib/env";
import { cloudRunResourceFilter } from "@/lib/env";
import type { ChartPoint, MonitoringTimeSeries, TimeRangeKey } from "@/types/dashboard";

type ITimestamp = protos.google.protobuf.ITimestamp;
type IAggregation = protos.google.monitoring.v3.IAggregation;

function ts(seconds: number): ITimestamp {
  return { seconds: Math.floor(seconds), nanos: 0 };
}

export function rangeToSeconds(key: TimeRangeKey): number {
  switch (key) {
    case "30m":
      return 30 * 60;
    case "1h":
      return 60 * 60;
    case "6h":
      return 6 * 60 * 60;
    case "24h":
      return 24 * 60 * 60;
    case "7d":
      return 7 * 24 * 60 * 60;
    default:
      return 60 * 60;
  }
}

export function alignmentSecondsForRange(key: TimeRangeKey): number {
  switch (key) {
    case "30m":
    case "1h":
      return 60;
    case "6h":
      return 300;
    case "24h":
      return 600;
    case "7d":
      return 3600;
    default:
      return 60;
  }
}

function intervalForRange(key: TimeRangeKey): { start: ITimestamp; end: ITimestamp } {
  const endSec = Math.floor(Date.now() / 1000);
  const startSec = endSec - rangeToSeconds(key);
  return { start: ts(startSec), end: ts(endSec) };
}

function revisionFilter(env: GcpEnv, revision: string): string {
  return `${base(env)} AND resource.labels.revision_name="${revision}"`;
}

const base = (env: GcpEnv) => cloudRunResourceFilter(env);

async function collectSeries(
  client: MetricServiceClient,
  projectId: string,
  filter: string,
  range: TimeRangeKey,
  aggregation: IAggregation,
): Promise<MonitoringTimeSeries[]> {
  const name = client.projectPath(projectId);
  const { start, end } = intervalForRange(range);
  const out: MonitoringTimeSeries[] = [];
  const iter = client.listTimeSeriesAsync({
    name,
    filter,
    interval: { startTime: start, endTime: end },
    aggregation,
    view: "FULL",
  });
  for await (const tsRow of iter) {
    out.push(tsRow);
  }
  return out;
}

function typedValueToNumber(
  tv: protos.google.monitoring.v3.ITypedValue | null | undefined,
): number | null {
  if (!tv) return null;
  if (tv.doubleValue !== undefined && tv.doubleValue !== null) {
    return Number(tv.doubleValue);
  }
  if (tv.int64Value !== undefined && tv.int64Value !== null) {
    return typeof tv.int64Value === "string"
      ? Number(tv.int64Value)
      : Number(tv.int64Value);
  }
  return null;
}

function distributionPercentile(
  dist: protos.google.api.IDistribution | null | undefined,
  p: 50 | 95 | 99,
): number | null {
  if (!dist?.bucketCounts || !dist.bucketOptions) return null;
  const total = (dist.bucketCounts ?? []).reduce<number>(
    (a, b) => a + Number(b ?? 0),
    0,
  );
  if (total <= 0) return null;
  const target = (p / 100) * total;
  let acc = 0;
  const bounds = dist.bucketOptions.exponentialBuckets
    ? buildExponentialBounds(dist.bucketOptions.exponentialBuckets)
    : dist.bucketOptions.linearBuckets
      ? buildLinearBounds(dist.bucketOptions.linearBuckets)
      : dist.bucketOptions.explicitBuckets?.bounds ?? [];
  for (let i = 0; i < dist.bucketCounts.length; i++) {
    acc += Number(dist.bucketCounts[i] ?? 0);
    if (acc >= target) {
      const upper = bounds[i] ?? bounds[bounds.length - 1] ?? 0;
      return upper;
    }
  }
  return null;
}

function buildExponentialBounds(b: {
  numFiniteBuckets?: number | null;
  growthFactor?: number | null;
  scale?: number | null;
}): number[] {
  const n = Number(b.numFiniteBuckets ?? 0);
  const growth = Number(b.growthFactor ?? 2);
  let x = Number(b.scale ?? 1);
  const arr: number[] = [x];
  for (let i = 0; i < n; i++) {
    x *= growth;
    arr.push(x);
  }
  return arr;
}

function buildLinearBounds(b: {
  numFiniteBuckets?: number | null;
  width?: number | null;
  offset?: number | null;
}): number[] {
  const n = Number(b.numFiniteBuckets ?? 0);
  const w = Number(b.width ?? 1);
  let x = Number(b.offset ?? 0) + w;
  const arr: number[] = [x];
  for (let i = 0; i < n; i++) {
    x += w;
    arr.push(x);
  }
  return arr;
}

export function mergeTimeSeriesToPoints(
  seriesList: MonitoringTimeSeries[],
  valueExtractor: (
    tv: protos.google.monitoring.v3.ITypedValue | null | undefined,
  ) => number | null,
): ChartPoint[] {
  const map = new Map<number, number[]>();
  for (const s of seriesList) {
    for (const p of s.points ?? []) {
      const end = p.interval?.endTime as ITimestamp | undefined;
      const sec = end?.seconds !== undefined ? Number(end.seconds) : null;
      if (sec === null) continue;
      const v = valueExtractor(p.value);
      if (v === null || Number.isNaN(v)) continue;
      const arr = map.get(sec) ?? [];
      arr.push(v);
      map.set(sec, arr);
    }
  }
  const keys = [...map.keys()].sort((a, b) => a - b);
  return keys.map((k) => {
    const vals = map.get(k) ?? [];
    const sum = vals.reduce((a, b) => a + b, 0);
    return { t: new Date(k * 1000).toISOString(), v: sum / vals.length };
  });
}

function mergeTimeSeriesSumPoints(
  seriesList: MonitoringTimeSeries[],
  valueExtractor: (
    tv: protos.google.monitoring.v3.ITypedValue | null | undefined,
  ) => number | null,
): ChartPoint[] {
  const map = new Map<number, number>();
  for (const s of seriesList) {
    for (const p of s.points ?? []) {
      const end = p.interval?.endTime as ITimestamp | undefined;
      const sec = end?.seconds !== undefined ? Number(end.seconds) : null;
      if (sec === null) continue;
      const v = valueExtractor(p.value);
      if (v === null || Number.isNaN(v)) continue;
      map.set(sec, (map.get(sec) ?? 0) + v);
    }
  }
  const keys = [...map.keys()].sort((a, b) => a - b);
  return keys.map((k) => ({ t: new Date(k * 1000).toISOString(), v: map.get(k) ?? 0 }));
}

export async function fetchRequestRateSeries(
  client: MetricServiceClient,
  env: GcpEnv,
  range: TimeRangeKey,
): Promise<ChartPoint[]> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/request_count"`;
  const align = alignmentSecondsForRange(range);
  const series = await collectSeries(client, env.projectId, filter, range, {
    alignmentPeriod: { seconds: align },
    perSeriesAligner: "ALIGN_RATE",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  return mergeTimeSeriesSumPoints(series, typedValueToNumber);
}

export async function fetchInstanceCountSeries(
  client: MetricServiceClient,
  env: GcpEnv,
  range: TimeRangeKey,
): Promise<ChartPoint[]> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/container/instance_count"`;
  const align = alignmentSecondsForRange(range);
  const series = await collectSeries(client, env.projectId, filter, range, {
    alignmentPeriod: { seconds: align },
    perSeriesAligner: "ALIGN_MEAN",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  return mergeTimeSeriesSumPoints(series, typedValueToNumber);
}

export async function fetchLatencyPercentileSeries(
  client: MetricServiceClient,
  env: GcpEnv,
  range: TimeRangeKey,
  percentile: 50 | 95 | 99,
): Promise<ChartPoint[]> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/request_latencies"`;
  const align = alignmentSecondsForRange(range);
  const aligner =
    percentile === 50
      ? "ALIGN_PERCENTILE_50"
      : percentile === 95
        ? "ALIGN_PERCENTILE_95"
        : "ALIGN_PERCENTILE_99";
  const reducer =
    percentile === 50
      ? "REDUCE_PERCENTILE_50"
      : percentile === 95
        ? "REDUCE_PERCENTILE_95"
        : "REDUCE_PERCENTILE_99";
  const series = await collectSeries(client, env.projectId, filter, range, {
    alignmentPeriod: { seconds: align },
    perSeriesAligner: aligner,
    crossSeriesReducer: reducer,
    groupByFields: [],
  });
  return mergeTimeSeriesToPoints(series, (tv) => {
    const d = tv?.distributionValue;
    if (d) {
      const approx = distributionPercentile(d, percentile);
      if (approx !== null) return approx;
    }
    return typedValueToNumber(tv);
  });
}

export async function fetchErrorRatePercentSeries(
  client: MetricServiceClient,
  env: GcpEnv,
  range: TimeRangeKey,
): Promise<ChartPoint[]> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/request_count" AND (metric.labels.response_code_class="4xx" OR metric.labels.response_code_class="5xx")`;
  const align = alignmentSecondsForRange(range);
  const bad = await collectSeries(client, env.projectId, filter, range, {
    alignmentPeriod: { seconds: align },
    perSeriesAligner: "ALIGN_RATE",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  const totalF = `${base(env)} AND metric.type="run.googleapis.com/request_count"`;
  const total = await collectSeries(client, env.projectId, totalF, range, {
    alignmentPeriod: { seconds: align },
    perSeriesAligner: "ALIGN_RATE",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  const badPts = mergeTimeSeriesSumPoints(bad, typedValueToNumber);
  const totPts = mergeTimeSeriesSumPoints(total, typedValueToNumber);
  const totMap = new Map(totPts.map((p) => [p.t, p.v]));
  return badPts.map((p) => {
    const t = totMap.get(p.t) ?? 0;
    const pct = t > 0 ? (p.v / t) * 100 : 0;
    return { t: p.t, v: pct };
  });
}

export async function fetchLatestGauge(
  client: MetricServiceClient,
  env: GcpEnv,
  metricType: string,
): Promise<number> {
  const filter = `${base(env)} AND metric.type="${metricType}"`;
  const series = await collectSeries(client, env.projectId, filter, "1h", {
    alignmentPeriod: { seconds: 60 },
    perSeriesAligner: "ALIGN_MEAN",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  let max = 0;
  for (const s of series) {
    for (const p of s.points ?? []) {
      const v = typedValueToNumber(p.value);
      if (v !== null && v > max) max = v;
    }
  }
  return max;
}

export async function fetchCpuMemoryLatest(
  client: MetricServiceClient,
  env: GcpEnv,
): Promise<{ cpu: number; mem: number }> {
  const cpuFilter = `${base(env)} AND metric.type="run.googleapis.com/container/cpu/utilizations"`;
  const memFilter = `${base(env)} AND metric.type="run.googleapis.com/container/memory/utilizations"`;
  /** CPU / mémoire Cloud Run = distributions : pas ALIGN_MAX (invalide sur DELTA DISTRIBUTION). */
  const [cpuS, memS] = await Promise.all([
    collectSeries(client, env.projectId, cpuFilter, "1h", {
      alignmentPeriod: { seconds: 60 },
      perSeriesAligner: "ALIGN_PERCENTILE_95",
      crossSeriesReducer: "REDUCE_MEAN",
      groupByFields: [],
    }),
    collectSeries(client, env.projectId, memFilter, "1h", {
      alignmentPeriod: { seconds: 60 },
      perSeriesAligner: "ALIGN_PERCENTILE_95",
      crossSeriesReducer: "REDUCE_MEAN",
      groupByFields: [],
    }),
  ]);
  const lastCpu =
    cpuS.flatMap((s) => s.points ?? []).at(-1)?.value ?? undefined;
  const lastMem =
    memS.flatMap((s) => s.points ?? []).at(-1)?.value ?? undefined;
  const cpu = typedValueToNumber(lastCpu) ?? 0;
  const mem = typedValueToNumber(lastMem) ?? 0;
  return {
    cpu: Math.min(100, Math.max(0, cpu * 100)),
    mem: Math.min(100, Math.max(0, mem * 100)),
  };
}

export async function fetchRpsAndTotals(
  client: MetricServiceClient,
  env: GcpEnv,
): Promise<{ rps: number; requestsInWindow30m: number }> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/request_count"`;
  const series = await collectSeries(client, env.projectId, filter, "30m", {
    alignmentPeriod: { seconds: 60 },
    perSeriesAligner: "ALIGN_RATE",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  const pts = mergeTimeSeriesSumPoints(series, typedValueToNumber);
  const last = pts.at(-1)?.v ?? 0;
  const requestsInWindow30m = pts.reduce((a, p) => a + p.v * 60, 0);
  return { rps: last, requestsInWindow30m };
}

export async function fetchLatencyLatest(
  client: MetricServiceClient,
  env: GcpEnv,
): Promise<{ p50: number; p95: number; p99: number }> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/request_latencies"`;
  const results = await Promise.all(
    ([50, 95, 99] as const).map((pct) =>
      collectSeries(client, env.projectId, filter, "1h", {
        alignmentPeriod: { seconds: 60 },
        perSeriesAligner:
          pct === 50
            ? "ALIGN_PERCENTILE_50"
            : pct === 95
              ? "ALIGN_PERCENTILE_95"
              : "ALIGN_PERCENTILE_99",
        crossSeriesReducer:
          pct === 50
            ? "REDUCE_PERCENTILE_50"
            : pct === 95
              ? "REDUCE_PERCENTILE_95"
              : "REDUCE_PERCENTILE_99",
        groupByFields: [],
      }),
    ),
  );
  const readLast = (
    seriesList: MonitoringTimeSeries[],
    p: 50 | 95 | 99,
  ): number => {
    const pts = seriesList.flatMap((s) => s.points ?? []);
    const last = pts.at(-1)?.value;
    const dist = last?.distributionValue;
    if (dist) {
      const v = distributionPercentile(dist, p);
      if (v !== null) return v;
    }
    const n = typedValueToNumber(last);
    return n ?? 0;
  };
  return {
    p50: readLast(results[0], 50),
    p95: readLast(results[1], 95),
    p99: readLast(results[2], 99),
  };
}

export async function fetchErrorClassRates(
  client: MetricServiceClient,
  env: GcpEnv,
): Promise<{ p4: number; p5: number }> {
  const align = { alignmentPeriod: { seconds: 60 }, perSeriesAligner: "ALIGN_RATE" as const };
  const totalF = `${base(env)} AND metric.type="run.googleapis.com/request_count"`;
  const f4 = `${base(env)} AND metric.type="run.googleapis.com/request_count" AND metric.labels.response_code_class="4xx"`;
  const f5 = `${base(env)} AND metric.type="run.googleapis.com/request_count" AND metric.labels.response_code_class="5xx"`;
  const [tot, s4, s5] = await Promise.all([
    collectSeries(client, env.projectId, totalF, "1h", {
      ...align,
      crossSeriesReducer: "REDUCE_SUM",
      groupByFields: [],
    }),
    collectSeries(client, env.projectId, f4, "1h", {
      ...align,
      crossSeriesReducer: "REDUCE_SUM",
      groupByFields: [],
    }),
    collectSeries(client, env.projectId, f5, "1h", {
      ...align,
      crossSeriesReducer: "REDUCE_SUM",
      groupByFields: [],
    }),
  ]);
  const sumRps = (sl: MonitoringTimeSeries[]) =>
    mergeTimeSeriesSumPoints(sl, typedValueToNumber).at(-1)?.v ?? 0;
  const t = sumRps(tot);
  const b4 = sumRps(s4);
  const b5 = sumRps(s5);
  return {
    p4: t > 0 ? (b4 / t) * 100 : 0,
    p5: t > 0 ? (b5 / t) * 100 : 0,
  };
}

export async function fetchMaxConcurrency(
  client: MetricServiceClient,
  env: GcpEnv,
): Promise<number | null> {
  try {
    const v = await fetchLatestGauge(
      client,
      env,
      "run.googleapis.com/container/max_request_concurrencies",
    );
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

export async function countColdStartsFromLogs(
  env: GcpEnv,
  windowSec: number,
  revision?: string,
): Promise<number> {
  const logging = getLoggingClient();
  const since = new Date(Date.now() - windowSec * 1000).toISOString();
  const parts = [
    `resource.type="cloud_run_revision"`,
    `resource.labels.service_name="${env.serviceName}"`,
    `resource.labels.location="${env.region}"`,
    `timestamp>="${since}"`,
    `(textPayload:"Starting new instance" OR textPayload:"Starting new container" OR jsonPayload.message:"Starting new instance")`,
  ];
  if (revision) {
    parts.push(`resource.labels.revision_name="${revision}"`);
  }
  const filter = parts.join(" AND ");
  const [entries] = await logging.getEntries({
    filter,
    pageSize: 5000,
    orderBy: "timestamp desc",
  });
  return entries.length;
}

export async function fetchInvocationCount(
  client: MetricServiceClient,
  env: GcpEnv,
  range: TimeRangeKey,
): Promise<number> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/request_count"`;
  const align = alignmentSecondsForRange(range);
  const series = await collectSeries(client, env.projectId, filter, range, {
    alignmentPeriod: { seconds: align },
    perSeriesAligner: "ALIGN_DELTA",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  const pts = mergeTimeSeriesSumPoints(series, typedValueToNumber);
  return pts.reduce((a, p) => a + p.v, 0);
}

export async function fetchAverageInstances(
  client: MetricServiceClient,
  env: GcpEnv,
  range: TimeRangeKey,
): Promise<number> {
  const pts = await fetchInstanceCountSeries(client, env, range);
  if (pts.length === 0) return 0;
  const sum = pts.reduce((a, p) => a + p.v, 0);
  return sum / pts.length;
}

/** vCPU-second cumulés sur la fenêtre (ALIGN_DELTA). */
export async function fetchCpuAllocationSecondsSum(
  client: MetricServiceClient,
  env: GcpEnv,
  range: TimeRangeKey,
): Promise<number> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/container/cpu/allocation_time"`;
  const align = alignmentSecondsForRange(range);
  const series = await collectSeries(client, env.projectId, filter, range, {
    alignmentPeriod: { seconds: align },
    perSeriesAligner: "ALIGN_DELTA",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  const pts = mergeTimeSeriesSumPoints(series, typedValueToNumber);
  return pts.reduce((a, p) => a + p.v, 0);
}

/** GiB-second cumulés (allocation mémoire). */
export async function fetchMemoryAllocationGibSecondsSum(
  client: MetricServiceClient,
  env: GcpEnv,
  range: TimeRangeKey,
): Promise<number> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/container/memory/allocation_time"`;
  const align = alignmentSecondsForRange(range);
  const series = await collectSeries(client, env.projectId, filter, range, {
    alignmentPeriod: { seconds: align },
    perSeriesAligner: "ALIGN_DELTA",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  const pts = mergeTimeSeriesSumPoints(series, typedValueToNumber);
  return pts.reduce((a, p) => a + p.v, 0);
}

export interface RevisionMetrics {
  p99LatencyMs: number;
  errorRatePercent: number;
  coldStarts: number;
}

export async function fetchRevisionMetrics(
  client: MetricServiceClient,
  env: GcpEnv,
  revision: string,
): Promise<RevisionMetrics> {
  const rf = revisionFilter(env, revision);
  const latFilter = `${rf} AND metric.type="run.googleapis.com/request_latencies"`;
  const totF = `${rf} AND metric.type="run.googleapis.com/request_count"`;
  const badF = `${rf} AND metric.type="run.googleapis.com/request_count" AND (metric.labels.response_code_class="4xx" OR metric.labels.response_code_class="5xx")`;
  const [latS, totS, badS, cold] = await Promise.all([
    collectSeries(client, env.projectId, latFilter, "1h", {
      alignmentPeriod: { seconds: 60 },
      perSeriesAligner: "ALIGN_PERCENTILE_99",
      crossSeriesReducer: "REDUCE_PERCENTILE_99",
      groupByFields: [],
    }),
    collectSeries(client, env.projectId, totF, "1h", {
      alignmentPeriod: { seconds: 60 },
      perSeriesAligner: "ALIGN_RATE",
      crossSeriesReducer: "REDUCE_SUM",
      groupByFields: [],
    }),
    collectSeries(client, env.projectId, badF, "1h", {
      alignmentPeriod: { seconds: 60 },
      perSeriesAligner: "ALIGN_RATE",
      crossSeriesReducer: "REDUCE_SUM",
      groupByFields: [],
    }),
    countColdStartsFromLogs(env, 3600, revision),
  ]);
  const latPts = latS.flatMap((s) => s.points ?? []);
  const lastLat = latPts.at(-1)?.value;
  let p99 = 0;
  if (lastLat?.distributionValue) {
    const d = distributionPercentile(lastLat.distributionValue, 99);
    p99 = d ?? typedValueToNumber(lastLat) ?? 0;
  } else {
    p99 = typedValueToNumber(lastLat) ?? 0;
  }
  const totR = mergeTimeSeriesSumPoints(totS, typedValueToNumber).at(-1)?.v ?? 0;
  const badR = mergeTimeSeriesSumPoints(badS, typedValueToNumber).at(-1)?.v ?? 0;
  const errPct = totR > 0 ? (badR / totR) * 100 : 0;
  return { p99LatencyMs: p99, errorRatePercent: errPct, coldStarts: cold };
}

/** Volume horaire (requêtes / heure) sur 7 jours pour heatmap. */
export async function fetchHourlyRequestVolume7d(
  client: MetricServiceClient,
  env: GcpEnv,
): Promise<ChartPoint[]> {
  const filter = `${base(env)} AND metric.type="run.googleapis.com/request_count"`;
  const series = await collectSeries(client, env.projectId, filter, "7d", {
    alignmentPeriod: { seconds: 3600 },
    perSeriesAligner: "ALIGN_DELTA",
    crossSeriesReducer: "REDUCE_SUM",
    groupByFields: [],
  });
  return mergeTimeSeriesSumPoints(series, typedValueToNumber);
}
