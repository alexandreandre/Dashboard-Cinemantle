import { NextRequest } from "next/server";
import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { resolveHeatmapYear } from "@/lib/puzzles/resolve-puzzles";
import { heatmapYearDataSchema } from "@/lib/schemas/puzzles-response";

export const dynamic = "force-dynamic";

function parseYear(raw: string | null): number {
  const y = Number.parseInt(raw ?? "", 10);
  const cur = new Date().getUTCFullYear();
  if (!Number.isFinite(y) || y < 2020 || y > 2035) return cur;
  return y;
}

export async function GET(req: NextRequest) {
  try {
    const year = parseYear(req.nextUrl.searchParams.get("year"));
    const raw = await resolveHeatmapYear(year);
    const data = heatmapYearDataSchema.parse(raw);
    return jsonResponse(apiSuccess(data, { year }));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Erreur /api/puzzles/heatmap-year")),
      500,
    );
  }
}
