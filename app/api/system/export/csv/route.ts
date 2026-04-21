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

export const dynamic = "force-dynamic";

function toCsv(rows: Record<string, string | number>[]): string {
  if (rows.length === 0) return "t\n";
  const headers = Object.keys(rows[0]);
  const esc = (v: string | number) => {
    const s = String(v);
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h] ?? "")).join(",")),
  ];
  return lines.join("\n");
}

export async function GET(req: NextRequest) {
  try {
    const env = gcpEnvFromRequest(req);
    const client = getMetricServiceClient();
    const [vol, lat, err, inst] = await Promise.all([
      fetchRequestRateSeries(client, env, "24h"),
      fetchLatencyPercentileSeries(client, env, "24h", 99),
      fetchErrorRatePercentSeries(client, env, "24h"),
      fetchInstanceCountSeries(client, env, "24h"),
    ]);
    const idx = new Map<string, Record<string, string | number>>();
    const merge = (label: string, pts: { t: string; v: number }[]) => {
      for (const p of pts) {
        const row = idx.get(p.t) ?? { t: p.t };
        row[label] = p.v;
        idx.set(p.t, row);
      }
    };
    merge("rps", vol);
    merge("p99_latency_ms", lat);
    merge("error_rate_pct", err);
    merge("instances", inst);
    const rows = Array.from(idx.values()).sort((a, b) =>
      String(a.t).localeCompare(String(b.t)),
    );
    const csv = toCsv(rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cloud-run-metrics-24h.csv"`,
      },
    });
  } catch (e) {
    const message = formatServerError(e, "Erreur export");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
