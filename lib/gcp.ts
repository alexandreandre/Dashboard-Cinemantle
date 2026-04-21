import { MetricServiceClient } from "@google-cloud/monitoring";
import { Logging } from "@google-cloud/logging";
import { RevisionsClient, ServicesClient } from "@google-cloud/run";
import { resolveCredentialsPath } from "@/lib/env";

let metricClient: MetricServiceClient | null = null;
let loggingClient: Logging | null = null;
let runClient: ServicesClient | null = null;
let revisionsClient: RevisionsClient | null = null;

/**
 * Initialise le chemin des credentials (relatif au cwd) avant instanciation des clients.
 */
function ensureCredentialsEnv(): void {
  const resolved = resolveCredentialsPath();
  if (resolved) {
    process.env.GOOGLE_APPLICATION_CREDENTIALS = resolved;
  }
}

/**
 * `@grpc/grpc-js` re-jette parfois les erreurs `CANCELLED` des streams
 * interrompus (navigation rapide, strict mode, tail logs qui ferme) vers
 * `process.uncaughtException`, ce qui spamme les logs dev et peut arrêter
 * le process. On les absorbe une seule fois ici.
 */
function installCancelledGrpcSuppressor(): void {
  const g = globalThis as unknown as { __crDashGrpcSuppressor?: boolean };
  if (g.__crDashGrpcSuppressor) return;
  g.__crDashGrpcSuppressor = true;
  const isCancelled = (err: unknown): boolean => {
    if (!err || typeof err !== "object") return false;
    const e = err as { code?: number; details?: string; message?: string };
    if (e.code === 1) return true;
    const m = String(e.message ?? "") + " " + String(e.details ?? "");
    return m.includes("CANCELLED") || m.includes("Cancelled on client");
  };
  process.on("uncaughtException", (err) => {
    if (isCancelled(err)) return;
    throw err;
  });
  process.on("unhandledRejection", (err) => {
    if (isCancelled(err)) return;
    throw err as Error;
  });
}

export function getMetricServiceClient(): MetricServiceClient {
  ensureCredentialsEnv();
  installCancelledGrpcSuppressor();
  if (!metricClient) {
    metricClient = new MetricServiceClient();
  }
  return metricClient;
}

export function getLoggingClient(): Logging {
  ensureCredentialsEnv();
  installCancelledGrpcSuppressor();
  if (!loggingClient) {
    loggingClient = new Logging();
  }
  return loggingClient;
}

export function getRunServicesClient(): ServicesClient {
  ensureCredentialsEnv();
  installCancelledGrpcSuppressor();
  if (!runClient) {
    runClient = new ServicesClient();
  }
  return runClient;
}

export function getRunRevisionsClient(): RevisionsClient {
  ensureCredentialsEnv();
  installCancelledGrpcSuppressor();
  if (!revisionsClient) {
    revisionsClient = new RevisionsClient();
  }
  return revisionsClient;
}

export function resetGcpClientsForTests(): void {
  metricClient = null;
  loggingClient = null;
  runClient = null;
  revisionsClient = null;
}
