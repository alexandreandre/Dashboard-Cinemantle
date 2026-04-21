import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { resolvePuzzlesCandidates } from "@/lib/puzzles/resolve-puzzles";
import { puzzlesCandidatesDataSchema } from "@/lib/schemas/puzzles-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await resolvePuzzlesCandidates();
    const data = puzzlesCandidatesDataSchema.parse(raw);
    return jsonResponse(apiSuccess(data));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Erreur /api/puzzles/candidates")),
      500,
    );
  }
}
