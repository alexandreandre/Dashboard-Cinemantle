import { NextRequest, NextResponse } from "next/server";
import { formatServerError } from "@/lib/api-error";
import { getRunServicesClient } from "@/lib/gcp";
import { gcpEnvFromRequest } from "@/lib/dashboard-context";
import { buildCacheKey, cachedSWR } from "@/lib/server-cache";

export const dynamic = "force-dynamic";

interface ServicesPayload {
  region: string;
  services: { name: string; displayName: string; uri: string }[];
}

async function computeServices(
  projectId: string,
  region: string,
): Promise<ServicesPayload> {
  const client = getRunServicesClient();
  const parent = client.locationPath(projectId, region);
  const services: ServicesPayload["services"] = [];
  for await (const s of client.listServicesAsync({ parent })) {
    const short =
      s.name?.split("/services/").pop() ?? s.name ?? "unknown";
    services.push({
      name: short,
      displayName: short,
      uri: s.uri ?? "",
    });
  }
  return { region, services };
}

export async function GET(req: NextRequest) {
  try {
    const env = gcpEnvFromRequest(req);
    const region =
      req.nextUrl.searchParams.get("region")?.trim() || env.region;
    const key = buildCacheKey("services", { project: env.projectId, region });
    const payload = await cachedSWR(
      key,
      () => computeServices(env.projectId, region),
      { freshMs: 2 * 60_000, staleMs: 15 * 60_000 },
    );
    return NextResponse.json(payload);
  } catch (e) {
    const message = formatServerError(e, "Erreur services");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
