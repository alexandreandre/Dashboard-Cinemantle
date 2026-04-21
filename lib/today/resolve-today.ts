import { getRedis } from "@/lib/redis";
import {
  mockTodayAttempts,
  mockTodayFirstGuesses,
  mockTodayLive,
} from "@/lib/mocks/today-mocks";
import type {
  TodayAttemptsData,
  TodayFirstGuessesData,
  TodayLiveData,
} from "@/types/today-api";

const KEY_ONLINE = "ccc:today:online_players";
const KEY_ATTEMPTS = "ccc:today:attempts_total";

/**
 * Données live : merge optionnel Redis (compteurs publiés par le jeu) + mock pour le reste.
 */
export async function resolveTodayLive(): Promise<TodayLiveData> {
  const base = mockTodayLive();
  const r = getRedis();
  if (!r) return base;

  try {
    const [onlineRaw, attemptsRaw] = await Promise.all([
      r.get(KEY_ONLINE),
      r.get(KEY_ATTEMPTS),
    ]);
    const online =
      typeof onlineRaw === "number"
        ? onlineRaw
        : typeof onlineRaw === "string"
          ? Number.parseInt(onlineRaw, 10)
          : undefined;
    const attempts =
      typeof attemptsRaw === "number"
        ? attemptsRaw
        : typeof attemptsRaw === "string"
          ? Number.parseInt(attemptsRaw, 10)
          : undefined;

    return {
      ...base,
      ...(Number.isFinite(online) ? { onlinePlayers: online as number } : {}),
      ...(Number.isFinite(attempts)
        ? { attemptsToday: attempts as number }
        : {}),
    };
  } catch {
    return base;
  }
}

export async function resolveTodayAttempts(): Promise<TodayAttemptsData> {
  return mockTodayAttempts();
}

export async function resolveTodayFirstGuesses(): Promise<TodayFirstGuessesData> {
  return mockTodayFirstGuesses();
}
