/**
 * Formate les erreurs GCP / réseau pour les réponses API (JSON lisible côté client).
 */
export function formatServerError(e: unknown, fallback: string): string {
  const raw = e instanceof Error ? e.message : String(e);

  if (raw.includes("PERMISSION_DENIED") || raw.includes("7 PERMISSION_DENIED")) {
    return [
      raw,
      "",
      "Accès GCP refusé pour ce compte de service. Vérifications :",
      "1) IAM → attribuer au SA : roles/monitoring.viewer, roles/logging.viewer, roles/run.viewer",
      "2) APIs activées : Cloud Monitoring, Cloud Logging, Cloud Run",
      "3) GCP_PROJECT_ID, GCP_SERVICE_NAME, GCP_REGION correspondent au service réellement déployé",
    ].join("\n");
  }

  if (raw.includes("ENOENT") || raw.includes("no such file")) {
    return [
      raw,
      "",
      "Fichier de credentials introuvable. Vérifiez GOOGLE_APPLICATION_CREDENTIALS dans .env.local (chemin relatif à la racine du projet).",
    ].join("\n");
  }

  if (raw.includes("GCP_PROJECT_ID manquant") || raw.includes("GCP_SERVICE_NAME manquant")) {
    return raw;
  }

  return raw || fallback;
}
