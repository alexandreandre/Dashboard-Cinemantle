import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { resolvePlayersRetention } from "@/lib/players/resolve-players";
import { playersRetentionDataSchema } from "@/lib/schemas/players-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await resolvePlayersRetention();
    const data = playersRetentionDataSchema.parse(raw);
    return jsonResponse(apiSuccess(data));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Erreur /api/players/retention")),
      500,
    );
  }
}
