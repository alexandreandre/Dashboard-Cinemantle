import { NextRequest, NextResponse } from "next/server";
import { formatServerError } from "@/lib/api-error";
import { getMetricServiceClient } from "@/lib/gcp";
import { gcpEnvFromRequest } from "@/lib/dashboard-context";
import {
  fetchErrorRatePercentSeries,
  fetchInstanceCountSeries,
  fetchLatencyPercentileSeries,
  fetchRequestRateSeries,
} from "@/lib/monitoring-queries";
import type { SeriesBundle, TimeRangeKey } from "@/types/dashboard";
import { buildCacheKey, cachedSWR } from "@/lib/server-cache";

export const dynamic = "force-dynamic";

const RANGES: TimeRangeKey[] = ["30m", "1h", "6h", "24h", "7d"];

function parseRange(v: string | null): TimeRangeKey {
  if (v && RANGES.includes(v as TimeRangeKey)) return v as TimeRangeKey;
  return "1h";
}

async function computeSeries(
  env: ReturnType<typeof gcpEnvFromRequest>,
  range: TimeRangeKey,
): Promise<SeriesBundle> {
  const client = getMetricServiceClient();
  const [requestVolume, latencyP99, errorRatePercent, instanceCount] =
    await Promise.all([
      fetchRequestRateSeries(client, env, range),
      fetchLatencyPercentileSeries(client, env, range, 99),
      fetchErrorRatePercentSeries(client, env, range),
      fetchInstanceCountSeries(client, env, range),
    ]);
  return { range, requestVolume, latencyP99, errorRatePercent, instanceCount };
}

/** TTL proportionnels à la plage : une série 7j change peu en 2 min. */
function ttlForRange(range: TimeRangeKey): { freshMs: number; staleMs: number } {
  switch (range) {
    case "30m":
    case "1h":
      return { freshMs: 20_000, staleMs: 180_000 };
    case "6h":
      return { freshMs: 60_000, staleMs: 600_000 };
    case "24h":
      return { freshMs: 120_000, staleMs: 1_200_000 };
    case "7d":
      return { freshMs: 300_000, staleMs: 3_600_000 };
  }
}

export async function GET(req: NextRequest) {
  try {
    const env = gcpEnvFromRequest(req);
    const range = parseRange(req.nextUrl.searchParams.get("range"));
    const key = buildCacheKey("metrics.series", {
      project: env.projectId,
      service: env.serviceName,
      region: env.region,
      range,
    });
    const bundle = await cachedSWR(
      key,
      () => computeSeries(env, range),
      ttlForRange(range),
    );
    return NextResponse.json(bundle);
  } catch (e) {
    const message = formatServerError(e, "Erreur séries");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
