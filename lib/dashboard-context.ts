import type { NextRequest } from "next/server";
import { loadGcpEnv, type GcpEnv } from "@/lib/env";

export function gcpEnvFromRequest(req: NextRequest): GcpEnv {
  const env = loadGcpEnv();
  const service = req.nextUrl.searchParams.get("service")?.trim();
  const region = req.nextUrl.searchParams.get("region")?.trim();
  return {
    ...env,
    serviceName: service || env.serviceName,
    region: region || env.region,
  };
}
