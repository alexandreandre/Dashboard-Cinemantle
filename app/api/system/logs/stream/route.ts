import type { Entry } from "@google-cloud/logging";
import { NextRequest } from "next/server";
import { getLoggingClient } from "@/lib/gcp";
import { gcpEnvFromRequest } from "@/lib/dashboard-context";
import { entryToLogLine } from "@/lib/log-line";

export const dynamic = "force-dynamic";

function isCancelledGrpcError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: number; message?: string };
  if (e.code === 1) return true;
  const m = String(e.message ?? "");
  return m.includes("CANCELLED") || m.includes("Cancelled on client");
}

export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();
  const env = gcpEnvFromRequest(req);
  const logging = getLoggingClient();
  const filter = [
    `resource.type="cloud_run_revision"`,
    `resource.labels.service_name="${env.serviceName}"`,
    `resource.labels.location="${env.region}"`,
  ].join(" AND ");

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const safeEnqueue = (chunk: Uint8Array) => {
        if (closed) return;
        try {
          controller.enqueue(chunk);
        } catch {
          closed = true;
        }
      };

      const send = (event: string, data: unknown) => {
        if (closed) return;
        const payload =
          typeof data === "string" ? data : JSON.stringify(data);
        safeEnqueue(
          encoder.encode(`event: ${event}\ndata: ${payload}\n\n`),
        );
      };

      send("ready", { ok: true });

      let seq = 0;
      const duplex = logging.tailEntries({
        resourceNames: [`projects/${env.projectId}`],
        filter,
        bufferWindow: 2,
      });

      const onData = (resp: { entries: Entry[] }) => {
        if (closed) return;
        for (const e of resp.entries) {
          send("log", entryToLogLine(e, seq++));
        }
      };

      function cleanup() {
        if (closed) return;
        closed = true;
        duplex.removeListener("data", onData);
        duplex.removeListener("error", onError);
        duplex.removeListener("end", onEnd);
        try {
          const d = duplex as { abort?: () => void };
          if (typeof d.abort === "function") d.abort();
        } catch {
          /* ignore */
        }
        try {
          controller.close();
        } catch {
          /* ignore */
        }
      }

      const onError = (err: Error) => {
        if (closed) return;
        if (isCancelledGrpcError(err)) {
          cleanup();
          return;
        }
        send("error", { message: err.message });
        cleanup();
      };

      const onEnd = () => {
        cleanup();
      };

      duplex.on("data", onData);
      duplex.on("error", onError);
      duplex.on("end", onEnd);

      req.signal.addEventListener("abort", cleanup, { once: true });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
