import path from "node:path";
import { z } from "zod";

/** Chaîne optionnelle : vide ou absente → `undefined`. */
function optTrimmed(schema: z.ZodString = z.string()) {
  return z.preprocess((v) => {
    if (v === undefined || v === null) return undefined;
    if (typeof v !== "string") return v;
    const t = v.trim();
    return t === "" ? undefined : t;
  }, schema.optional());
}

function numFromEnv(defaultVal: number) {
  return z.preprocess((v) => {
    if (v === undefined || v === null || v === "") return defaultVal;
    const n = Number(v);
    return Number.isFinite(n) ? n : defaultVal;
  }, z.number());
}

const serverEnvSchema = z.object({
  // Postgres / Neon
  DATABASE_URL: optTrimmed(z.string().min(1)),

  // Upstash Redis
  UPSTASH_REDIS_REST_URL: optTrimmed(z.string().url()),
  UPSTASH_REDIS_REST_TOKEN: optTrimmed(z.string().min(1)),

  // PostHog (serveur)
  POSTHOG_API_KEY: optTrimmed(z.string().min(1)),
  POSTHOG_HOST: z.preprocess(
    (v) => (v === undefined || v === "" ? "https://eu.posthog.com" : v),
    z.string().url(),
  ),
  POSTHOG_PROJECT_ID: optTrimmed(z.string().min(1)),

  // GCP (monitoring Cloud Run)
  GCP_PROJECT_ID: z.string().trim().min(1, "GCP_PROJECT_ID requis"),
  GCP_SERVICE_NAME: z.string().trim().min(1, "GCP_SERVICE_NAME requis"),
  GCP_REGION: z.preprocess(
    (v) => {
      if (v === undefined || v === null || v === "") return "europe-west1";
      return typeof v === "string" ? v.trim() : v;
    },
    z.string().min(1),
  ),
  GOOGLE_APPLICATION_CREDENTIALS: optTrimmed(z.string()),

  // Basic auth dashboard (optionnel tant que le middleware n’est pas branché)
  DASHBOARD_USER: optTrimmed(z.string()),
  DASHBOARD_PASSWORD: optTrimmed(z.string()),

  // AdSense (optionnel)
  ADSENSE_CLIENT_ID: optTrimmed(z.string()),
  ADSENSE_CLIENT_SECRET: optTrimmed(z.string()),
  ADSENSE_REFRESH_TOKEN: optTrimmed(z.string()),
  ADSENSE_ACCOUNT_ID: optTrimmed(z.string()),

  // Modèle revenu estimé
  ECPM_DEFAULT_USD: numFromEnv(3),
  ECPM_FR_EUR: numFromEnv(3.5),
  ECPM_US_USD: numFromEnv(8),
  ECPM_UK_GBP: numFromEnv(5),
  ECPM_DE_EUR: numFromEnv(4),
  FILL_RATE: numFromEnv(0.85),
  IMPRESSIONS_PER_PAGEVIEW: numFromEnv(1),
  IMPRESSIONS_PER_SOLVE: numFromEnv(0.6),

  // Coût Cloud Run
  CLOUD_RUN_CPU: numFromEnv(1),
  CLOUD_RUN_MEMORY_GIB: numFromEnv(0.5),
  PRICE_VCPU_SECOND: numFromEnv(0.000_024),
  PRICE_GIB_SECOND: numFromEnv(0.000_002_5),
  PRICE_REQUESTS_PER_MILLION: numFromEnv(0.4),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export interface GcpEnv {
  projectId: string;
  serviceName: string;
  region: string;
  credentialsPath: string | undefined;
  cloudRunCpu: number;
  cloudRunMemoryGib: number;
  priceVcpuSecond: number;
  priceGibSecond: number;
  pricePerMillionRequests: number;
}

let cachedEnv: ServerEnv | null = null;

function readProcessEnv(): Record<string, string | undefined> {
  return {
    DATABASE_URL: process.env.DATABASE_URL,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    POSTHOG_API_KEY: process.env.POSTHOG_API_KEY,
    POSTHOG_HOST: process.env.POSTHOG_HOST,
    POSTHOG_PROJECT_ID: process.env.POSTHOG_PROJECT_ID,
    GCP_PROJECT_ID: process.env.GCP_PROJECT_ID,
    GCP_SERVICE_NAME: process.env.GCP_SERVICE_NAME,
    GCP_REGION: process.env.GCP_REGION,
    GOOGLE_APPLICATION_CREDENTIALS: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    DASHBOARD_USER: process.env.DASHBOARD_USER,
    DASHBOARD_PASSWORD: process.env.DASHBOARD_PASSWORD,
    ADSENSE_CLIENT_ID: process.env.ADSENSE_CLIENT_ID,
    ADSENSE_CLIENT_SECRET: process.env.ADSENSE_CLIENT_SECRET,
    ADSENSE_REFRESH_TOKEN: process.env.ADSENSE_REFRESH_TOKEN,
    ADSENSE_ACCOUNT_ID: process.env.ADSENSE_ACCOUNT_ID,
    ECPM_DEFAULT_USD: process.env.ECPM_DEFAULT_USD,
    ECPM_FR_EUR: process.env.ECPM_FR_EUR,
    ECPM_US_USD: process.env.ECPM_US_USD,
    ECPM_UK_GBP: process.env.ECPM_UK_GBP,
    ECPM_DE_EUR: process.env.ECPM_DE_EUR,
    FILL_RATE: process.env.FILL_RATE,
    IMPRESSIONS_PER_PAGEVIEW: process.env.IMPRESSIONS_PER_PAGEVIEW,
    IMPRESSIONS_PER_SOLVE: process.env.IMPRESSIONS_PER_SOLVE,
    CLOUD_RUN_CPU: process.env.CLOUD_RUN_CPU,
    CLOUD_RUN_MEMORY_GIB: process.env.CLOUD_RUN_MEMORY_GIB,
    PRICE_VCPU_SECOND: process.env.PRICE_VCPU_SECOND,
    PRICE_GIB_SECOND: process.env.PRICE_GIB_SECOND,
    PRICE_REQUESTS_PER_MILLION: process.env.PRICE_REQUESTS_PER_MILLION,
  };
}

/**
 * Variables d’environnement typées (Zod). Réservé au runtime serveur.
 * Met en cache le résultat après le premier appel réussi.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() ne peut être appelé que côté serveur");
  }
  if (!cachedEnv) {
    const parsed = serverEnvSchema.safeParse(readProcessEnv());
    if (!parsed.success) {
      const msg = parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      throw new Error(`Variables d’environnement invalides: ${msg}`);
    }
    cachedEnv = parsed.data;
  }
  return cachedEnv;
}

/** Invalide le cache (tests uniquement). */
export function resetServerEnvCache(): void {
  cachedEnv = null;
}

/** Résout un chemin de clé JSON GCP (relatif au cwd du projet). */
export function resolveCredentialsPath(
  raw: string | undefined = process.env.GOOGLE_APPLICATION_CREDENTIALS,
): string | undefined {
  if (!raw) return undefined;
  if (path.isAbsolute(raw)) return raw;
  return path.join(process.cwd(), raw);
}

export function loadGcpEnv(): GcpEnv {
  const e = getServerEnv();
  return {
    projectId: e.GCP_PROJECT_ID,
    serviceName: e.GCP_SERVICE_NAME,
    region: e.GCP_REGION,
    credentialsPath: resolveCredentialsPath(e.GOOGLE_APPLICATION_CREDENTIALS),
    cloudRunCpu: e.CLOUD_RUN_CPU,
    cloudRunMemoryGib: e.CLOUD_RUN_MEMORY_GIB,
    priceVcpuSecond: e.PRICE_VCPU_SECOND,
    priceGibSecond: e.PRICE_GIB_SECOND,
    pricePerMillionRequests: e.PRICE_REQUESTS_PER_MILLION,
  };
}

export function cloudRunResourceFilter(env: GcpEnv): string {
  return [
    `resource.type="cloud_run_revision"`,
    `resource.labels.service_name="${env.serviceName}"`,
    `resource.labels.location="${env.region}"`,
  ].join(" AND ");
}
