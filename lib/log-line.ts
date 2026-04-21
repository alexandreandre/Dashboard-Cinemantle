import type { Entry } from "@google-cloud/logging";
import type { LogLinePayload } from "@/types/dashboard";

function stringifyData(data: unknown): string {
  if (data === null || data === undefined) return "";
  if (typeof data === "string") return data;
  try {
    return JSON.stringify(data);
  } catch {
    return String(data);
  }
}

export function entryToLogLine(entry: Entry, index: number): LogLinePayload {
  const m = entry.metadata;
  const severity = String(m.severity ?? "DEFAULT");
  const tsRaw = m.timestamp;
  const timestamp =
    tsRaw instanceof Date
      ? tsRaw.toISOString()
      : typeof tsRaw === "string"
        ? tsRaw
        : new Date().toISOString();
  const text = stringifyData(entry.data);
  const rawSearch = [
    text,
    severity,
    m.insertId,
    m.logName,
    m.trace,
    JSON.stringify(m.labels ?? {}),
    JSON.stringify(m.httpRequest ?? {}),
  ]
    .filter(Boolean)
    .join(" ");
  const id = `${m.insertId ?? "e"}-${timestamp}-${index}`;
  return { id, timestamp, severity, text, rawSearch };
}
