import type { GcpEnv } from "@/lib/env";

export interface CostBreakdown {
  usdPerHour: number;
  usdToday: number;
  projectedMonthlyUsd: number;
  computeUsd: number;
  requestUsd: number;
  invocationsLast24h: number;
  vcpuSecondsLast24h: number;
  gibSecondsLast24h: number;
}

export function computeCostEstimate(
  env: GcpEnv,
  invocations24h: number,
  vcpuSeconds24h: number,
  gibSeconds24h: number,
): CostBreakdown {
  const requestUsd =
    (invocations24h / 1_000_000) * env.pricePerMillionRequests;
  const computeUsd =
    vcpuSeconds24h * env.priceVcpuSecond +
    gibSeconds24h * env.priceGibSecond;
  const usdPerHour = (computeUsd + requestUsd) / 24;
  const hoursToday = new Date().getUTCHours() + new Date().getUTCMinutes() / 60;
  const usdToday = usdPerHour * Math.min(24, Math.max(1, hoursToday));
  const projectedMonthlyUsd = (computeUsd + requestUsd) * (30 / 1);
  return {
    usdPerHour,
    usdToday,
    projectedMonthlyUsd,
    computeUsd,
    requestUsd,
    invocationsLast24h: invocations24h,
    vcpuSecondsLast24h: vcpuSeconds24h,
    gibSecondsLast24h: gibSeconds24h,
  };
}

/** Estimation si la métrique billable est absente : secondes vCPU ≈ instances_moy × durée × CPU alloué */
export function fallbackVcpuGibSeconds(
  avgInstances: number,
  windowSeconds: number,
  env: GcpEnv,
): { vcpu: number; gib: number } {
  const vcpu = avgInstances * windowSeconds * env.cloudRunCpu;
  const gib = avgInstances * windowSeconds * env.cloudRunMemoryGib;
  return { vcpu, gib };
}
