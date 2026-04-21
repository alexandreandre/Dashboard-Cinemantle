import { NextRequest, NextResponse } from "next/server";
import { formatServerError } from "@/lib/api-error";
import { gcpEnvFromRequest } from "@/lib/dashboard-context";
import { getLoggingClient } from "@/lib/gcp";
import { entryToLogLine } from "@/lib/log-line";
import type { LogLinePayload } from "@/types/dashboard";
import { buildCacheKey, cachedSWR } from "@/lib/server-cache";

export const dynamic = "force-dynamic";

const WINDOW_MS = 60 * 60 * 1000;
const PAGE_SIZE = 200;

async function computeRecentLogs(
  env: ReturnType<typeof gcpEnvFromRequest>,
): Promise<LogLinePayload[]> {
  const logging = getLoggingClient();
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const filter = [
    `resource.type="cloud_run_revision"`,
    `resource.labels.service_name="${env.serviceName}"`,
    `resource.labels.location="${env.region}"`,
    `timestamp>="${since}"`,
  ].join(" AND ");

  const [entries] = await logging.getEntries({
    filter,
    pageSize: PAGE_SIZE,
    orderBy: "timestamp desc",
  });
  const chronological = [...entries].reverse();
  return chronological.map((e, i) => entryToLogLine(e, i));
}

export async function GET(req: NextRequest) {
  try {
    const env = gcpEnvFromRequest(req);
    const key = buildCacheKey("logs.recent", {
      project: env.projectId,
      service: env.serviceName,
      region: env.region,
    });
    const lines = await cachedSWR(key, () => computeRecentLogs(env), {
      // Le flux temps réel passe par /api/system/logs/stream : ici on veut juste
      // une fenêtre récente, aucune raison de la recalculer toutes les secondes.
      freshMs: 10_000,
      staleMs: 60_000,
    });
    return NextResponse.json({ lines });
  } catch (e) {
    const message = formatServerError(e, "Erreur logs récents");
    return NextResponse.json({ lines: [], error: message }, { status: 500 });
  }
}
