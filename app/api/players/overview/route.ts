import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { resolvePlayersOverview } from "@/lib/players/resolve-players";
import { playersOverviewDataSchema } from "@/lib/schemas/players-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await resolvePlayersOverview();
    const data = playersOverviewDataSchema.parse(raw);
    return jsonResponse(apiSuccess(data));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Erreur /api/players/overview")),
      500,
    );
  }
}
