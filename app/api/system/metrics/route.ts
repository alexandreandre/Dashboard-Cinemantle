import { NextRequest, NextResponse } from "next/server";
import { formatServerError } from "@/lib/api-error";
import { getMetricServiceClient, getRunServicesClient } from "@/lib/gcp";
import { gcpEnvFromRequest } from "@/lib/dashboard-context";
import {
  alignmentSecondsForRange,
  countColdStartsFromLogs,
  fetchAverageInstances,
  fetchCpuAllocationSecondsSum,
  fetchCpuMemoryLatest,
  fetchErrorClassRates,
  fetchInstanceCountSeries,
  fetchInvocationCount,
  fetchLatencyLatest,
  fetchLatencyPercentileSeries,
  fetchMaxConcurrency,
  fetchMemoryAllocationGibSecondsSum,
  fetchRequestRateSeries,
  fetchRpsAndTotals,
} from "@/lib/monitoring-queries";
import { computeCostEstimate, fallbackVcpuGibSeconds } from "@/lib/cost";
import type { ChartPoint, MetricsSnapshot } from "@/types/dashboard";
import { buildCacheKey, cachedSWR } from "@/lib/server-cache";

export const dynamic = "force-dynamic";

function buildCostSparkline(
  volume: ChartPoint[],
  avgInstances: number,
  alignSec: number,
  env: ReturnType<typeof gcpEnvFromRequest>,
): ChartPoint[] {
  let cum = 0;
  return volume.map((p) => {
    const reqs = p.v * alignSec;
    const instCost =
      avgInstances *
      alignSec *
      env.cloudRunCpu *
      env.priceVcpuSecond *
      0.2;
    cum +=
      (reqs / 1_000_000) * env.pricePerMillionRequests +
      instCost +
      avgInstances *
        alignSec *
        env.cloudRunMemoryGib *
        env.priceGibSecond *
        0.2;
    return { t: p.t, v: cum };
  });
}

interface MetricsPayload {
  snapshot: MetricsSnapshot;
  cost: ReturnType<typeof computeCostEstimate>;
  serviceUrl: string;
  service: { name: string; region: string; projectId: string };
}

async function computeMetrics(
  env: ReturnType<typeof gcpEnvFromRequest>,
): Promise<MetricsPayload> {
  const client = getMetricServiceClient();

  const [
    rpsTot,
    lat,
    cpuMem,
    err,
    maxConc,
    instSeries30,
    latSeries30,
    inv24,
    coldCount,
    vol30,
    vol24,
    vcpuAlloc,
    gibAlloc,
    avgInst24,
  ] = await Promise.all([
    fetchRpsAndTotals(client, env),
    fetchLatencyLatest(client, env),
    fetchCpuMemoryLatest(client, env),
    fetchErrorClassRates(client, env),
    fetchMaxConcurrency(client, env),
    fetchInstanceCountSeries(client, env, "30m"),
    fetchLatencyPercentileSeries(client, env, "30m", 99),
    fetchInvocationCount(client, env, "24h"),
    countColdStartsFromLogs(env, 30 * 60),
    fetchRequestRateSeries(client, env, "30m"),
    fetchRequestRateSeries(client, env, "24h"),
    fetchCpuAllocationSecondsSum(client, env, "24h").catch(() => 0),
    fetchMemoryAllocationGibSecondsSum(client, env, "24h").catch(() => 0),
    fetchAverageInstances(client, env, "24h"),
  ]);

  const align30 = alignmentSecondsForRange("30m");
  const totalReq30 = vol30.reduce((a, p) => a + p.v * align30, 0);
  const coldRate = totalReq30 > 0 ? (coldCount / totalReq30) * 100 : 0;

  let vcpu24 = vcpuAlloc;
  let gib24 = gibAlloc;
  if (vcpu24 <= 0 && gib24 <= 0) {
    const fb = fallbackVcpuGibSeconds(avgInst24, 86400, env);
    vcpu24 = fb.vcpu;
    gib24 = fb.gib;
  }

  const cost = computeCostEstimate(env, inv24, vcpu24, gib24);
  const align24 = alignmentSecondsForRange("24h");
  const spark = buildCostSparkline(vol24, avgInst24, align24, env);

  const activeInstances =
    instSeries30.length > 0
      ? instSeries30[instSeries30.length - 1]?.v ?? 0
      : 0;

  const snapshot: MetricsSnapshot = {
    fetchedAt: new Date().toISOString(),
    requestsPerSecond: rpsTot.rps,
    requestsTotalWindow: rpsTot.requestsInWindow30m,
    latencyMs: lat,
    activeInstances,
    maxConcurrency: maxConc,
    coldStartCount: coldCount,
    coldStartRatePercent: Math.min(100, coldRate),
    cpuUtilizationPercent: cpuMem.cpu,
    memoryUtilizationPercent: cpuMem.mem,
    rate4xxPercent: err.p4,
    rate5xxPercent: err.p5,
    latencySeries30m: latSeries30,
    costSparklineToday: spark,
  };

  let serviceUrl = "";
  try {
    const run = getRunServicesClient();
    const resource = run.servicePath(
      env.projectId,
      env.region,
      env.serviceName,
    );
    const [svc] = await run.getService({ name: resource });
    serviceUrl = svc.uri ?? "";
  } catch {
    serviceUrl = "";
  }

  return {
    snapshot,
    cost,
    serviceUrl,
    service: {
      name: env.serviceName,
      region: env.region,
      projectId: env.projectId,
    },
  };
}

export async function GET(req: NextRequest) {
  try {
    const env = gcpEnvFromRequest(req);
    const key = buildCacheKey("metrics", {
      project: env.projectId,
      service: env.serviceName,
      region: env.region,
    });
    const payload = await cachedSWR(key, () => computeMetrics(env), {
      freshMs: 15_000,
      staleMs: 120_000,
    });
    return NextResponse.json(payload);
  } catch (e) {
    const message = formatServerError(e, "Erreur métriques");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
