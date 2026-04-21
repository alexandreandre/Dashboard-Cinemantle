import type { Entry, GetEntriesResponse } from "@google-cloud/logging";
import { getLoggingClient } from "@/lib/gcp";
import type { GcpEnv } from "@/lib/env";

export function isLikelyPublicIp(ip: string): boolean {
  if (!ip || ip === "127.0.0.1") return false;
  if (ip.startsWith("10.") || ip.startsWith("192.168.")) return false;
  if (ip.startsWith("172.")) {
    const p = ip.split(".").map(Number);
    if (p[1] !== undefined && p[1] >= 16 && p[1] <= 31) return false;
  }
  return true;
}

export function extractClientIp(entry: Entry): string | null {
  const hr = entry.metadata.httpRequest as
    | { remoteIp?: string | null }
    | undefined;
  if (hr?.remoteIp) {
    return hr.remoteIp.split(",")[0]?.trim() ?? null;
  }
  const data = entry.data;
  if (data && typeof data === "object" && "httpRequest" in data) {
    const nested = (data as { httpRequest?: { remoteIp?: string } })
      .httpRequest;
    if (nested?.remoteIp) {
      return nested.remoteIp.split(",")[0]?.trim() ?? null;
    }
  }
  return null;
}

/** Filtre Cloud Logging : requêtes HTTP du service (pour IP client, volume, etc.). */
export function cloudRunHttpRequestLogFilter(
  env: GcpEnv,
  sinceIso: string,
): string {
  return [
    `resource.type="cloud_run_revision"`,
    `resource.labels.service_name="${env.serviceName}"`,
    `resource.labels.location="${env.region}"`,
    `timestamp>="${sinceIso}"`,
    `httpRequest.requestMethod!=""`,
  ].join(" AND ");
}

/**
 * Compte les IP client distinctes (logs), avec pagination plafonnée.
 * Sur gros trafic, le nombre est un minorant si capped=true.
 */
export async function countUniqueClientIps(
  env: GcpEnv,
  sinceIso: string,
  options?: { maxEntries?: number; pageSize?: number },
): Promise<{ unique: number; scanned: number; capped: boolean }> {
  const maxEntries = options?.maxEntries ?? 12_000;
  const pageSize = options?.pageSize ?? 1000;
  const logging = getLoggingClient();
  const filter = cloudRunHttpRequestLogFilter(env, sinceIso);
  const ips = new Set<string>();
  let scanned = 0;
  let pageToken: string | undefined;
  let capped = false;

  while (scanned < maxEntries) {
    const res = (await logging.getEntries({
      filter,
      pageSize: Math.min(pageSize, maxEntries - scanned),
      orderBy: "timestamp desc",
      pageToken,
    })) as GetEntriesResponse;
    const entries = res[0];
    const apiResponse = res[2];
    for (const e of entries) {
      const ip = extractClientIp(e);
      if (ip && isLikelyPublicIp(ip)) ips.add(ip);
    }
    scanned += entries.length;
    pageToken = apiResponse?.nextPageToken ?? undefined;
    if (!pageToken || entries.length === 0) break;
    if (scanned >= maxEntries) {
      capped = true;
      break;
    }
  }

  return { unique: ips.size, scanned, capped };
}
