import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { todayAttemptsDataSchema } from "@/lib/schemas/today-response";
import { resolveTodayAttempts } from "@/lib/today/resolve-today";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await resolveTodayAttempts();
    const data = todayAttemptsDataSchema.parse(raw);
    return jsonResponse(apiSuccess(data));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Erreur /api/today/attempts")),
      500,
    );
  }
}
