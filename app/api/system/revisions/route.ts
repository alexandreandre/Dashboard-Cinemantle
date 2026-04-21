import { NextRequest, NextResponse } from "next/server";
import { formatServerError } from "@/lib/api-error";
import { getRunRevisionsClient } from "@/lib/gcp";
import { gcpEnvFromRequest } from "@/lib/dashboard-context";
import { buildCacheKey, cachedSWR } from "@/lib/server-cache";

export const dynamic = "force-dynamic";

interface RevisionsPayload {
  revisions: { name: string; createTime?: string | null }[];
}

async function computeRevisions(
  projectId: string,
  region: string,
  service: string,
): Promise<RevisionsPayload> {
  const client = getRunRevisionsClient();
  const parent = client.servicePath(projectId, region, service);
  const revisions: RevisionsPayload["revisions"] = [];
  for await (const r of client.listRevisionsAsync({ parent })) {
    const short = r.name?.split("/revisions/").pop() ?? r.name ?? "";
    revisions.push({
      name: short,
      createTime:
        typeof r.createTime === "string"
          ? r.createTime
          : r.createTime
            ? `${r.createTime.seconds ?? ""}`
            : null,
    });
  }
  revisions.sort((a, b) => (b.name > a.name ? 1 : -1));
  return { revisions };
}

export async function GET(req: NextRequest) {
  try {
    const env = gcpEnvFromRequest(req);
    const region =
      req.nextUrl.searchParams.get("region")?.trim() || env.region;
    const service =
      req.nextUrl.searchParams.get("service")?.trim() || env.serviceName;
    const key = buildCacheKey("revisions", {
      project: env.projectId,
      region,
      service,
    });
    const payload = await cachedSWR(
      key,
      () => computeRevisions(env.projectId, region, service),
      { freshMs: 2 * 60_000, staleMs: 15 * 60_000 },
    );
    return NextResponse.json(payload);
  } catch (e) {
    const message = formatServerError(e, "Erreur révisions");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
