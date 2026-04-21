import { NextRequest, NextResponse } from "next/server";
import { formatServerError } from "@/lib/api-error";
import { getMetricServiceClient, getRunServicesClient } from "@/lib/gcp";
import { gcpEnvFromRequest } from "@/lib/dashboard-context";
import { fetchRevisionMetrics } from "@/lib/monitoring-queries";
import { buildCacheKey, cachedSWR } from "@/lib/server-cache";

export const dynamic = "force-dynamic";

function trafficPercentForRevision(
  statuses: { revision?: string | null; percent?: number | null }[] | null | undefined,
  revisionShort: string,
): number {
  if (!statuses?.length) return 0;
  const hit = statuses.find((s) => {
    const r = s.revision ?? "";
    return r === revisionShort || r.endsWith(`/${revisionShort}`);
  });
  return hit?.percent ?? 0;
}

async function computeCompare(
  env: ReturnType<typeof gcpEnvFromRequest>,
  region: string,
  service: string,
  a: string,
  b: string,
) {
  const client = getMetricServiceClient();
  const run = getRunServicesClient();
  const serviceName = run.servicePath(env.projectId, region, service);
  const [[svc], ma, mb] = await Promise.all([
    run.getService({ name: serviceName }),
    fetchRevisionMetrics(client, env, a),
    fetchRevisionMetrics(client, env, b),
  ]);
  const statuses = svc.trafficStatuses ?? [];
  return {
    a: {
      revision: a,
      trafficPercent: trafficPercentForRevision(statuses, a),
      ...ma,
    },
    b: {
      revision: b,
      trafficPercent: trafficPercentForRevision(statuses, b),
      ...mb,
    },
  };
}

export async function GET(req: NextRequest) {
  try {
    const env = gcpEnvFromRequest(req);
    const a = req.nextUrl.searchParams.get("a")?.trim();
    const b = req.nextUrl.searchParams.get("b")?.trim();
    if (!a || !b) {
      return NextResponse.json(
        { error: "Paramètres a et b (noms de révision) requis" },
        { status: 400 },
      );
    }
    const region =
      req.nextUrl.searchParams.get("region")?.trim() || env.region;
    const service =
      req.nextUrl.searchParams.get("service")?.trim() || env.serviceName;
    const key = buildCacheKey("revisions.compare", {
      project: env.projectId,
      region,
      service,
      a,
      b,
    });
    const payload = await cachedSWR(
      key,
      () => computeCompare(env, region, service, a, b),
      { freshMs: 60_000, staleMs: 10 * 60_000 },
    );
    return NextResponse.json(payload);
  } catch (e) {
    const message = formatServerError(e, "Erreur comparaison");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
