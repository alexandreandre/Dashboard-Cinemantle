import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { todayLiveDataSchema } from "@/lib/schemas/today-response";
import { resolveTodayLive } from "@/lib/today/resolve-today";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await resolveTodayLive();
    const data = todayLiveDataSchema.parse(raw);
    return jsonResponse(apiSuccess(data));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Erreur /api/today/live")),
      500,
    );
  }
}
