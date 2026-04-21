/**
 * Cache in-memory pour les routes API.
 *
 * - TTL « frais » (ms) : tant qu'on est sous ce seuil, on sert direct la valeur.
 * - TTL « stale » (ms) : au-delà de `freshMs` mais sous `staleMs`, on sert
 *   l'ancienne valeur et on relance un refetch en arrière-plan (SWR).
 * - Au-delà de `staleMs`, on attend le nouveau fetch.
 * - Single-flight : deux appels concurrents avec la même clé partagent la
 *   même promesse.
 *
 * Le cache vit sur `globalThis` pour survivre aux hot reloads Next.js en dev.
 */

interface CachedEntry<T> {
  value: T;
  storedAt: number;
}

interface CacheStore {
  entries: Map<string, CachedEntry<unknown>>;
  inflight: Map<string, Promise<unknown>>;
}

const STORE_KEY = "__crDashServerCache__";

function store(): CacheStore {
  const g = globalThis as unknown as Record<string, CacheStore | undefined>;
  let s = g[STORE_KEY];
  if (!s) {
    s = { entries: new Map(), inflight: new Map() };
    g[STORE_KEY] = s;
  }
  return s;
}

export interface SwrOptions {
  /** Durée pendant laquelle la valeur est considérée fraîche (ms). */
  freshMs: number;
  /** Durée totale avant expiration dure (ms). Défaut : 10× freshMs. */
  staleMs?: number;
}

/**
 * Récupère la valeur associée à `key`, en la recalculant si nécessaire.
 * - Fraîche  : retour immédiat.
 * - Stale    : retour immédiat de l'ancienne valeur + refetch en background.
 * - Expirée  : on attend le fetch (en single-flight).
 */
export async function cachedSWR<T>(
  key: string,
  fn: () => Promise<T>,
  { freshMs, staleMs }: SwrOptions,
): Promise<T> {
  const s = store();
  const now = Date.now();
  const hardStale = staleMs ?? freshMs * 10;
  const cached = s.entries.get(key) as CachedEntry<T> | undefined;

  if (cached) {
    const age = now - cached.storedAt;
    if (age < freshMs) {
      return cached.value;
    }
    if (age < hardStale) {
      // Stale : on renvoie tout de suite, et on rafraîchit en arrière-plan.
      if (!s.inflight.has(key)) {
        const p = fn()
          .then((v) => {
            s.entries.set(key, { value: v, storedAt: Date.now() });
            return v;
          })
          .catch(() => {
            // on garde la vieille valeur plutôt que de faire sauter la route
            return cached.value;
          })
          .finally(() => {
            s.inflight.delete(key);
          });
        s.inflight.set(key, p);
      }
      return cached.value;
    }
  }

  // Pas de valeur utilisable : on attend, en single-flight.
  const existing = s.inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const p = fn()
    .then((v) => {
      s.entries.set(key, { value: v, storedAt: Date.now() });
      return v;
    })
    .finally(() => {
      s.inflight.delete(key);
    });
  s.inflight.set(key, p);
  return p;
}

/** Invalide une clé (utile pour forcer un refresh via un bouton futur). */
export function invalidate(key: string): void {
  store().entries.delete(key);
}

/** Construit une clé stable à partir d'un nom logique et de paramètres. */
export function buildCacheKey(
  route: string,
  params: Record<string, string | number | undefined | null>,
): string {
  const parts: string[] = [route];
  const keys = Object.keys(params).sort();
  for (const k of keys) {
    const v = params[k];
    if (v === undefined || v === null || v === "") continue;
    parts.push(`${k}=${String(v)}`);
  }
  return parts.join("|");
}
