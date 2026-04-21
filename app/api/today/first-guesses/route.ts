import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { todayFirstGuessesDataSchema } from "@/lib/schemas/today-response";
import { resolveTodayFirstGuesses } from "@/lib/today/resolve-today";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await resolveTodayFirstGuesses();
    const data = todayFirstGuessesDataSchema.parse(raw);
    return jsonResponse(apiSuccess(data));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Erreur /api/today/first-guesses")),
      500,
    );
  }
}
