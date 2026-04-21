import { NextRequest } from "next/server";
import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { mockInsightsToday } from "@/lib/mocks/today-mocks";
import { insightsPageDataSchema } from "@/lib/schemas/today-response";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  try {
    const page = req.nextUrl.searchParams.get("page") ?? "today";
    const insights =
      page === "today" ? mockInsightsToday() : mockInsightsToday().slice(0, 0);
    const data = insightsPageDataSchema.parse({ insights });
    return jsonResponse(apiSuccess(data, { page }));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Erreur /api/insights")),
      500,
    );
  }
}
