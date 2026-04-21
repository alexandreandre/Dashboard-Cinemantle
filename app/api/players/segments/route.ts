import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { resolvePlayersSegments } from "@/lib/players/resolve-players";
import { playersSegmentsDataSchema } from "@/lib/schemas/players-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await resolvePlayersSegments();
    const data = playersSegmentsDataSchema.parse(raw);
    return jsonResponse(apiSuccess(data));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Erreur /api/players/segments")),
      500,
    );
  }
}
