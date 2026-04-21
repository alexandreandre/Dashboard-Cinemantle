import { formatServerError } from "@/lib/api-error";
import { apiError, apiSuccess, jsonResponse } from "@/lib/api-envelope";
import { resolvePuzzleDetail } from "@/lib/puzzles/resolve-puzzles";
import { isoDate, puzzleDetailDataSchema } from "@/lib/schemas/puzzles-response";

export const dynamic = "force-dynamic";

type RouteCtx = { params: { date: string } };

export async function GET(_req: Request, { params }: RouteCtx) {
  try {
    const date = isoDate.parse(params.date);
    const raw = await resolvePuzzleDetail(date);
    const data = puzzleDetailDataSchema.parse(raw);
    return jsonResponse(apiSuccess(data, { date }));
  } catch (e) {
    return jsonResponse(
      apiError(formatServerError(e, "Date invalide ou erreur puzzle")),
      400,
    );
  }
}
