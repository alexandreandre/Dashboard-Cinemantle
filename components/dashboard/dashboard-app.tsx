"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import useSWR from "swr";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Brush,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Bell,
  Clipboard,
  Keyboard,
  LayoutDashboard,
  Radar,
  RefreshCw,
  ScrollText,
  Settings2,
  Sparkles,
} from "lucide-react";
import { PanelBoundary } from "@/components/dashboard/panel-boundary";
import { useDashboardPrefs } from "@/hooks/useDashboardPrefs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CostBreakdown } from "@/lib/cost";
import type {
  AlertRuleStored,
  LogLinePayload,
  MetricsSnapshot,
  SeriesBundle,
  TimeRangeKey,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

const LS_ALERT_RULES = "cr-dash-alert-rules";
const LS_ALERT_HIST = "cr-dash-alert-hist";

const NAV = [
  { id: "overview", label: "Vue d’ensemble", icon: LayoutDashboard },
  { id: "logs", label: "Logs", icon: ScrollText },
  { id: "charts", label: "Courbes", icon: BarChart3 },
  { id: "revisions", label: "Révisions", icon: GitCompareIcon },
  { id: "cost", label: "Coût", icon: Sparkles },
  { id: "alerts", label: "Alertes", icon: Bell },
  { id: "settings", label: "Réglages", icon: Settings2 },
] as const;

function GitCompareIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="6" r="3" />
      <path d="M6 9v12" />
      <path d="M18 9v12" />
      <path d="M6 15h12" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="18" r="3" />
    </svg>
  );
}

type NavId = (typeof NAV)[number]["id"];

interface RevCmp {
  revision: string;
  trafficPercent: number;
  p99LatencyMs: number;
  errorRatePercent: number;
  coldStarts: number;
}

interface MetricsResponse {
  snapshot: MetricsSnapshot;
  cost: CostBreakdown;
  serviceUrl: string;
  service: { name: string; region: string; projectId: string };
}

function severityColor(sev: string): string {
  switch (sev) {
    case "ERROR":
    case "CRITICAL":
    case "ALERT":
    case "EMERGENCY":
      return "text-red-400";
    case "WARNING":
      return "text-amber-400";
    case "INFO":
      return "text-sky-400";
    case "DEBUG":
      return "text-muted-foreground";
    default:
      return "text-foreground";
  }
}

function badgeTone(pct: number, kind: "err" | "ok"): string {
  if (kind === "ok") {
    if (pct < 1) return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
    if (pct < 3) return "bg-amber-500/15 text-amber-700 dark:text-amber-400";
    return "bg-red-500/15 text-red-600 dark:text-red-400";
  }
  if (pct < 1) return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
  if (pct < 5) return "bg-amber-500/15 text-amber-700 dark:text-amber-400";
  return "bg-red-500/15 text-red-600 dark:text-red-400";
}

function loadRules(): AlertRuleStored[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LS_ALERT_RULES);
    return raw ? (JSON.parse(raw) as AlertRuleStored[]) : [];
  } catch {
    return [];
  }
}

function saveRules(r: AlertRuleStored[]) {
  window.localStorage.setItem(LS_ALERT_RULES, JSON.stringify(r));
}

function pushAlertHistory(line: string) {
  const raw = window.localStorage.getItem(LS_ALERT_HIST);
  const arr: string[] = raw ? JSON.parse(raw as string) : [];
  arr.unshift(`${new Date().toISOString()} — ${line}`);
  window.localStorage.setItem(LS_ALERT_HIST, JSON.stringify(arr.slice(0, 50)));
}

export function DashboardApp() {
  const prefs = useDashboardPrefs();
  const { setTheme, theme } = useTheme();
  const [section, setSection] = useState<NavId>("overview");
  const [timeRange, setTimeRange] = useState<TimeRangeKey>("1h");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [logSev, setLogSev] = useState<string>("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [logLines, setLogLines] = useState<LogLinePayload[]>([]);
  const [logPaused, setLogPaused] = useState(false);
  const [logAutoScroll, setLogAutoScroll] = useState(true);
  const logRef = useRef<HTMLDivElement>(null);
  const logSearchRef = useRef<HTMLInputElement>(null);
  const [revA, setRevA] = useState("");
  const [revB, setRevB] = useState("");
  const [alertRules, setAlertRules] = useState<AlertRuleStored[]>([]);
  const [alertHist, setAlertHist] = useState<string[]>([]);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);
  const chartRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const ctxQ = prefs.ctxQuery();

  /**
   * `/api/system/metrics` alimente le header, les cartes overview, la vue coût
   * et les alertes → on le garde toujours actif.
   * Les autres fetches utilisent `null` comme clé SWR tant que la section
   * n'est pas visible.
   */
  const metricsUrl = `/api/system/metrics${ctxQ}`;
  const { data: metrics, error: metricsErr, mutate: mutateMetrics } =
    useSWR<MetricsResponse>(metricsUrl, {
      refreshInterval: prefs.pollMs,
    });

  const seriesNeeded = section === "charts";
  const seriesUrl = seriesNeeded
    ? `/api/system/metrics/series?range=${timeRange}${ctxQ ? `&${ctxQ.slice(1)}` : ""}`
    : null;
  const { data: series } = useSWR<SeriesBundle>(seriesUrl, {
    refreshInterval: prefs.pollMs,
  });

  const effRegion = prefs.regionOverride || metrics?.service.region;
  const servicesUrl =
    section === "settings" && effRegion
      ? `/api/system/services?region=${encodeURIComponent(effRegion)}`
      : null;
  const { data: servicesList } = useSWR<{ services: { name: string; uri: string }[] }>(
    servicesUrl,
  );

  const revUrl = section === "revisions" ? `/api/system/revisions${ctxQ}` : null;
  const { data: revList } = useSWR<{ revisions: { name: string }[] }>(revUrl, {
    refreshInterval: 2 * 60_000,
  });

  useEffect(() => {
    setAlertRules(loadRules());
    try {
      const h = window.localStorage.getItem(LS_ALERT_HIST);
      setAlertHist(h ? (JSON.parse(h) as string[]) : []);
    } catch {
      setAlertHist([]);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && window.Notification?.permission === "default") {
      void window.Notification.requestPermission();
    }
  }, []);

  const snapshot = metrics?.snapshot;

  useEffect(() => {
    if (!snapshot) return;
    let breached: string | null = null;
    for (const r of alertRules) {
      let val = 0;
      if (r.metric === "p99_ms") val = snapshot.latencyMs.p99;
      else if (r.metric === "p95_ms") val = snapshot.latencyMs.p95;
      else if (r.metric === "error_5xx_pct") val = snapshot.rate5xxPercent;
      else if (r.metric === "error_4xx_pct") val = snapshot.rate4xxPercent;
      else if (r.metric === "instances") val = snapshot.activeInstances;
      else if (r.metric === "rps") val = snapshot.requestsPerSecond;
      const trip =
        r.operator === "gt" ? val > r.threshold : val < r.threshold;
      if (trip) breached = `${r.metric} ${r.operator} ${r.threshold} (valeur ${val.toFixed(2)})`;
    }
    setAlertBanner(breached);
    if (breached) {
      toast.warning(`Alerte : ${breached}`);
      pushAlertHistory(breached);
      setAlertHist((h) =>
        [`${new Date().toISOString()} — ${breached}`, ...h].slice(0, 50),
      );
      if (typeof window !== "undefined" && window.Notification?.permission === "granted") {
        new Notification("Cloud Run dashboard", { body: breached });
      }
    }
  }, [snapshot, alertRules]);

  useEffect(() => {
    /**
     * Le tail gRPC de Cloud Logging est coûteux : on ne l'ouvre que quand
     * la section Logs est visible. Quitter la section ferme proprement la
     * connexion (plus de `CANCELLED on client` en boucle).
     */
    if (section !== "logs") return;
    if (logPaused) return;
    const q = prefs.ctxQuery();
    let cancelled = false;
    let es: EventSource | null = null;

    const onLog = (ev: MessageEvent) => {
      try {
        const line = JSON.parse(ev.data) as LogLinePayload;
        setLogLines((prev) => [...prev.slice(-2000), line]);
      } catch {
        /* ignore */
      }
    };

    const onSseError = (ev: Event) => {
      if (!("data" in ev) || typeof (ev as MessageEvent).data !== "string") return;
      try {
        const d = JSON.parse((ev as MessageEvent).data) as { message?: string };
        if (d?.message) toast.error(d.message);
      } catch {
        /* ignore */
      }
    };

    void (async () => {
      if (cancelled) return;
      setLogLines([]);
      try {
        const r = await fetch(`/api/system/logs/recent${q}`);
        const data = (await r.json()) as {
          lines?: LogLinePayload[];
          error?: string;
        };
        if (cancelled) return;
        if (!r.ok && data.error) toast.error(data.error);
        if (data.lines?.length) setLogLines(data.lines);
      } catch {
        if (!cancelled) toast.error("Impossible de charger les logs récents");
      }

      if (cancelled) return;
      es = new EventSource(`/api/system/logs/stream${q}`);
      es.addEventListener("log", onLog as EventListener);
      es.addEventListener("error", onSseError as EventListener);
    })();

    return () => {
      cancelled = true;
      if (es) {
        es.removeEventListener("log", onLog as EventListener);
        es.removeEventListener("error", onSseError as EventListener);
        es.close();
      }
    };
  }, [section, logPaused, prefs.ctxQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (logAutoScroll && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logLines, logAutoScroll]);

  const cycleTimeRange = useCallback(() => {
    const order: TimeRangeKey[] = ["30m", "1h", "6h", "24h", "7d"];
    const i = order.indexOf(timeRange);
    setTimeRange(order[(i + 1) % order.length]);
  }, [timeRange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === "Escape") (e.target as HTMLElement).blur();
        return;
      }
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        void mutateMetrics();
        toast.message("Métriques actualisées");
      }
      if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        logSearchRef.current?.focus();
      }
      if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        cycleTimeRange();
      }
      if (e.key === "d" || e.key === "D") {
        e.preventDefault();
        setTheme(theme === "dark" ? "light" : "dark");
      }
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mutateMetrics, cycleTimeRange, setTheme, theme]);

  const filteredLogs = useMemo(() => {
    return logLines.filter((l) => {
      if (logSev !== "ALL" && l.severity !== logSev) return false;
      if (!logSearch.trim()) return true;
      return l.rawSearch.toLowerCase().includes(logSearch.toLowerCase());
    });
  }, [logLines, logSev, logSearch]);

  const compareUrl =
    revA && revB
      ? `/api/system/revisions/compare?a=${encodeURIComponent(revA)}&b=${encodeURIComponent(revB)}${ctxQ ? `&${ctxQ.slice(1)}` : ""}`
      : null;
  const { data: cmp } = useSWR<{ a: RevCmp; b: RevCmp }>(compareUrl, {
    refreshInterval: 60_000,
  });

  const exportChartPng = async (key: string) => {
    const el = chartRefs.current[key];
    if (!el) return;
    try {
      /** Chargement paresseux : 60 Ko+ que l'on ne paie qu'au premier export. */
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(el, { pixelRatio: 2 });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${key}.png`;
      a.click();
    } catch {
      toast.error("Export PNG impossible");
    }
  };

  const gridClass = prefs.compactLayout
    ? "flex flex-col gap-4"
    : "grid gap-4 xl:grid-cols-2";

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-56 shrink-0 border-r border-border bg-card/40 lg:flex lg:flex-col">
        <div className="flex items-center gap-2 border-b border-border px-4 py-4">
          <Radar className="size-6 text-teal-400" />
          <div className="font-semibold leading-tight">Cloud Run</div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 p-2">
          {NAV.map((n) => {
            const Icon = n.icon;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => setSection(n.id)}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors",
                  section === n.id
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0 opacity-80" />
                {n.label}
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card/30 px-4 py-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight">
                {metrics?.service.name ?? "…"}
              </h1>
              <Badge variant="outline" className="font-mono text-xs">
                {metrics?.service.region ?? "…"}
              </Badge>
              <span className="text-muted-foreground flex items-center gap-1 text-xs">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>
                Live
              </span>
            </div>
            <p className="text-muted-foreground text-xs">
              Dernière mise à jour :{" "}
              {snapshot?.fetchedAt
                ? new Date(snapshot.fetchedAt).toLocaleString()
                : "—"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void mutateMetrics()}
            >
              <RefreshCw className="size-4" />
              Rafraîchir
            </Button>
          </div>
        </header>

        {metricsErr ? (
          <div className="text-destructive whitespace-pre-wrap border-b border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
            {(metricsErr as Error).message}
          </div>
        ) : null}

        {alertBanner ? (
          <div className="bg-destructive/15 text-destructive border-b border-destructive/30 px-4 py-2 text-sm">
            <span className="font-medium">Alerte active :</span> {alertBanner}
          </div>
        ) : null}

        <div className="flex-1 space-y-6 overflow-y-auto p-4">
          {section === "overview" ? (
            <div className={gridClass}>
              <PanelBoundary title="Métriques">
                {!snapshot ? (
                  <Skeleton className="h-40 w-full" />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <MetricCard
                      title="Requêtes / s"
                      value={snapshot.requestsPerSecond.toFixed(2)}
                    />
                    <MetricCard
                      title="Requêtes (30 min)"
                      value={Math.round(snapshot.requestsTotalWindow).toString()}
                    />
                    <MetricCard
                      title="Instances actives"
                      value={snapshot.activeInstances.toFixed(0)}
                    />
                    <MetricCard
                      title="Concurrence max"
                      value={snapshot.maxConcurrency?.toString() ?? "—"}
                    />
                    <MetricCard
                      title="Cold starts (30 min)"
                      value={snapshot.coldStartCount.toString()}
                    />
                    <MetricCard
                      title="Taux cold start"
                      value={`${snapshot.coldStartRatePercent.toFixed(1)} %`}
                    />
                    <MetricCard
                      title="CPU %"
                      value={`${snapshot.cpuUtilizationPercent.toFixed(1)} %`}
                    />
                    <MetricCard
                      title="Mémoire %"
                      value={`${snapshot.memoryUtilizationPercent.toFixed(1)} %`}
                    />
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Latence</CardTitle>
                      </CardHeader>
                      <CardContent className="flex flex-wrap gap-2 text-sm">
                        <Badge variant="secondary">p50 {snapshot.latencyMs.p50.toFixed(0)} ms</Badge>
                        <Badge variant="secondary">p95 {snapshot.latencyMs.p95.toFixed(0)} ms</Badge>
                        <Badge variant="secondary">p99 {snapshot.latencyMs.p99.toFixed(0)} ms</Badge>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Erreurs HTTP</CardTitle>
                      </CardHeader>
                      <CardContent className="flex gap-2">
                        <Badge className={badgeTone(snapshot.rate4xxPercent, "err")}>4xx {snapshot.rate4xxPercent.toFixed(2)} %</Badge>
                        <Badge className={badgeTone(snapshot.rate5xxPercent, "err")}>5xx {snapshot.rate5xxPercent.toFixed(2)} %</Badge>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </PanelBoundary>
              <PanelBoundary title="Latence p99 (30 min)">
                <div ref={(el) => { chartRefs.current["lat30"] = el; }} className="h-64 w-full">
                  {snapshot ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={snapshot.latencySeries30m}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleTimeString()} minTickGap={24} />
                        <YAxis />
                        <Tooltip />
                        <Line type="monotone" dataKey="v" stroke="#2dd4bf" dot={false} name="p99 ms" />
                        <Brush dataKey="t" height={22} travellerWidth={8} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <Skeleton className="h-full w-full" />
                  )}
                </div>
                <Button size="sm" variant="outline" className="mt-2" type="button" onClick={() => void exportChartPng("lat30")}>Exporter PNG</Button>
              </PanelBoundary>
            </div>
          ) : null}

          {section === "logs" ? (
            <PanelBoundary title="Logs temps réel">
              <div className="flex flex-wrap gap-2 border-b border-border pb-2">
                <Select
                  value={logSev}
                  onValueChange={(v) => {
                    if (v) setLogSev(v);
                  }}
                >
                  <SelectTrigger className="w-40"><SelectValue placeholder="Sévérité" /></SelectTrigger>
                  <SelectContent>
                    {["ALL", "DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"].map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input ref={logSearchRef} placeholder="Recherche plein texte…" value={logSearch} onChange={(e) => setLogSearch(e.target.value)} className="max-w-md" />
                <Button type="button" variant={logPaused ? "default" : "outline"} size="sm" onClick={() => setLogPaused((p) => !p)}>{logPaused ? "Reprendre" : "Pause"}</Button>
                <div className="flex items-center gap-2 text-sm">
                  <Switch checked={logAutoScroll} onCheckedChange={setLogAutoScroll} id="as" />
                  <Label htmlFor="as">Auto-scroll</Label>
                </div>
              </div>
              <ScrollArea className="mt-2 h-[480px] w-full rounded-md border border-border bg-black/80 p-2 font-mono text-xs text-green-200">
                <div ref={logRef} className="space-y-1">
                  {filteredLogs.length === 0 ? (
                    <p className="px-2 py-6 text-center text-sm text-green-200/60">
                      Aucune entrée.
                    </p>
                  ) : (
                    filteredLogs.map((l) => (
                      <LogRow key={l.id} line={l} needle={logSearch} />
                    ))
                  )}
                </div>
              </ScrollArea>
            </PanelBoundary>
          ) : null}

          {section === "charts" ? (
            <div className={gridClass}>
              <ChartBlock
                title="Volume requêtes (RPS agrégé)"
                data={series?.requestVolume ?? []}
                dataKey="v"
                color="#38bdf8"
                range={timeRange}
                onRangeChange={setTimeRange}
                chartRef={(el) => { chartRefs.current["vol"] = el; }}
                onExport={() => void exportChartPng("vol")}
                overlay={null}
              />
              <ChartBlock
                title="Latence p99 (ms)"
                data={series?.latencyP99 ?? []}
                dataKey="v"
                color="#a78bfa"
                range={timeRange}
                onRangeChange={setTimeRange}
                chartRef={(el) => { chartRefs.current["lat"] = el; }}
                onExport={() => void exportChartPng("lat")}
                overlay={null}
              />
              <ChartBlock
                title="Taux d’erreur (%)"
                data={series?.errorRatePercent ?? []}
                dataKey="v"
                color="#fb7185"
                range={timeRange}
                onRangeChange={setTimeRange}
                chartRef={(el) => { chartRefs.current["err"] = el; }}
                onExport={() => void exportChartPng("err")}
                overlay={null}
              />
              <ChartBlock
                title="Instances"
                data={series?.instanceCount ?? []}
                dataKey="v"
                color="#34d399"
                range={timeRange}
                onRangeChange={setTimeRange}
                chartRef={(el) => { chartRefs.current["inst"] = el; }}
                onExport={() => void exportChartPng("inst")}
                overlay={null}
              />
            </div>
          ) : null}

          {section === "revisions" ? (
            <PanelBoundary title="Comparateur de révisions">
              <div className="mb-4 flex flex-wrap gap-3">
                <Select
                  value={revA}
                  onValueChange={(v) => {
                    if (v) setRevA(v);
                  }}
                >
                  <SelectTrigger className="w-64"><SelectValue placeholder="Révision A" /></SelectTrigger>
                  <SelectContent>
                    {(revList?.revisions ?? []).map((r) => (
                      <SelectItem key={r.name} value={r.name}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={revB}
                  onValueChange={(v) => {
                    if (v) setRevB(v);
                  }}
                >
                  <SelectTrigger className="w-64"><SelectValue placeholder="Révision B" /></SelectTrigger>
                  <SelectContent>
                    {(revList?.revisions ?? []).map((r) => (
                      <SelectItem key={`b-${r.name}`} value={r.name}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {cmp ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <RevisionCard side="A" row={cmp.a} other={cmp.b} />
                  <RevisionCard side="B" row={cmp.b} other={cmp.a} />
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Choisissez deux révisions.</p>
              )}
            </PanelBoundary>
          ) : null}

          {section === "cost" ? (
            <PanelBoundary title="Coût estimé">
              {metrics?.cost ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader><CardTitle className="text-base">Aujourd’hui (estim.)</CardTitle></CardHeader>
                    <CardContent className="text-2xl font-semibold">
                      {metrics.cost.usdToday.toFixed(4)} USD
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader><CardTitle className="text-base">Projection mensuelle</CardTitle></CardHeader>
                    <CardContent className="text-2xl font-semibold">
                      {metrics.cost.projectedMonthlyUsd.toFixed(2)} USD
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader><CardTitle className="text-base">Calcul (24 h)</CardTitle></CardHeader>
                    <CardContent className="space-y-1 text-sm">
                      <div>Requêtes : {metrics.cost.invocationsLast24h.toFixed(0)}</div>
                      <div>vCPU-s : {metrics.cost.vcpuSecondsLast24h.toFixed(0)}</div>
                      <div>GiB-s : {metrics.cost.gibSecondsLast24h.toFixed(0)}</div>
                      <Separator className="my-2" />
                      <div>Compute : {metrics.cost.computeUsd.toFixed(4)} USD</div>
                      <div>Requêtes : {metrics.cost.requestUsd.toFixed(4)} USD</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader><CardTitle className="text-base">Accumulation (sparkline)</CardTitle></CardHeader>
                    <CardContent className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={snapshot?.costSparklineToday ?? []}>
                          <Area type="monotone" dataKey="v" stroke="#2dd4bf" fill="#2dd4bf33" />
                          <XAxis dataKey="t" hide />
                          <Tooltip />
                        </AreaChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Skeleton className="h-40 w-full" />
              )}
            </PanelBoundary>
          ) : null}

          {section === "alerts" ? (
            <PanelBoundary title="Alertes">
              <AlertEditor
                rules={alertRules}
                onChange={(r) => {
                  setAlertRules(r);
                  saveRules(r);
                }}
              />
              <Card className="mt-4">
                <CardHeader><CardTitle className="text-base">Historique (50)</CardTitle></CardHeader>
                <CardContent className="max-h-60 space-y-1 overflow-y-auto font-mono text-xs">
                  {alertHist.map((h, i) => (
                    <div key={i}>{h}</div>
                  ))}
                </CardContent>
              </Card>
            </PanelBoundary>
          ) : null}

          {section === "settings" ? (
            <PanelBoundary title="Réglages">
              <div className="grid max-w-xl gap-4">
                <div>
                  <Label>Service Cloud Run</Label>
                  <Select
                    value={prefs.serviceOverride ? prefs.serviceOverride : "__env__"}
                    onValueChange={(v) =>
                      prefs.persistService(v === "__env__" || !v ? "" : v)
                    }
                  >
                    <SelectTrigger><SelectValue placeholder="Service" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__env__">(défaut .env)</SelectItem>
                      {(servicesList?.services ?? []).map((s) => (
                        <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Région</Label>
                  <Input
                    value={prefs.regionOverride || metrics?.service.region || ""}
                    onChange={(e) => prefs.persistRegion(e.target.value)}
                    placeholder="europe-west1"
                  />
                </div>
                <div>
                  <Label>Intervalle de polling</Label>
                  <Select
                    value={String(prefs.pollMs)}
                    onValueChange={(v) => prefs.persistPoll(Number(v))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5000">5 s</SelectItem>
                      <SelectItem value="10000">10 s</SelectItem>
                      <SelectItem value="15000">15 s</SelectItem>
                      <SelectItem value="30000">30 s</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                  <Label>Thème</Label>
                  <Tabs value={theme} onValueChange={(v) => setTheme(v)}>
                    <TabsList>
                      <TabsTrigger value="light">Clair</TabsTrigger>
                      <TabsTrigger value="dark">Sombre</TabsTrigger>
                      <TabsTrigger value="system">Système</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
                <div className="flex items-center justify-between">
                  <Label>Disposition compacte</Label>
                  <Switch checked={prefs.compactLayout} onCheckedChange={prefs.persistLayout} />
                </div>
                <a
                  href={`/api/system/export/csv${prefs.ctxQuery()}`}
                  download
                  className="border-input bg-background hover:bg-muted inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors"
                >
                  Exporter CSV (24 h)
                </a>
              </div>
            </PanelBoundary>
          ) : null}
        </div>
      </main>

      <button
        type="button"
        className="bg-primary text-primary-foreground hover:bg-primary/90 fixed bottom-6 right-6 z-50 flex size-10 items-center justify-center rounded-full border border-border"
        title="Raccourcis (?)"
        onClick={() => setShortcutsOpen(true)}
      >
        <Keyboard className="size-5" />
      </button>

      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Raccourcis clavier</DialogTitle>
          </DialogHeader>
          <ul className="list-inside list-disc space-y-1 text-sm">
            <li><kbd>R</kbd> — Rafraîchir les métriques</li>
            <li><kbd>L</kbd> — Focus recherche logs</li>
            <li><kbd>T</kbd> — Cycle plage temporelle courbes</li>
            <li><kbd>D</kbd> — Bascule clair / sombre</li>
            <li><kbd>?</kbd> — Cette aide</li>
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RevisionCard({ side, row, other }: { side: string; row: RevCmp; other: RevCmp }) {
  const dP99 = other.p99LatencyMs ? ((row.p99LatencyMs - other.p99LatencyMs) / other.p99LatencyMs) * 100 : 0;
  const dErr = other.errorRatePercent ? ((row.errorRatePercent - other.errorRatePercent) / Math.max(0.001, other.errorRatePercent)) * 100 : 0;
  const dCold = other.coldStarts ? ((row.coldStarts - other.coldStarts) / Math.max(1, other.coldStarts)) * 100 : 0;
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Révision {side}: {row.revision}</CardTitle></CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex justify-between">Trafic %<Badge>{row.trafficPercent}</Badge></div>
        <div className="flex justify-between">p99 ms<Badge className={dP99 <= 0 ? "bg-emerald-600" : "bg-red-600"}>{row.p99LatencyMs.toFixed(0)} ({dP99.toFixed(1)} %)</Badge></div>
        <div className="flex justify-between">Erreurs %<Badge className={dErr <= 0 ? "bg-emerald-600" : "bg-red-600"}>{row.errorRatePercent.toFixed(2)} ({dErr.toFixed(1)} %)</Badge></div>
        <div className="flex justify-between">Cold starts<Badge className={dCold <= 0 ? "bg-emerald-600" : "bg-red-600"}>{row.coldStarts} ({dCold.toFixed(1)} %)</Badge></div>
      </CardContent>
    </Card>
  );
}

function MetricCard({ title, value }: { title: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-xl font-semibold tabular-nums">{value}</CardContent>
    </Card>
  );
}

function LogRow({ line, needle }: { line: LogLinePayload; needle: string }) {
  const [hover, setHover] = useState(false);
  const parts = useMemo(() => {
    if (!needle.trim()) return [line.text] as string[];
    const low = line.text.toLowerCase();
    const n = needle.toLowerCase();
    const idx = low.indexOf(n);
    if (idx < 0) return [line.text];
    return [
      line.text.slice(0, idx),
      line.text.slice(idx, idx + needle.length),
      line.text.slice(idx + needle.length),
    ];
  }, [line.text, needle]);

  return (
    <div
      className="group relative whitespace-pre-wrap break-all"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <span className="text-muted-foreground">{line.timestamp} </span>
      <span className={severityColor(line.severity)}>[{line.severity}] </span>
      {parts.length === 3 ? (
        <>
          {parts[0]}
          <mark className="bg-yellow-500/40">{parts[1]}</mark>
          {parts[2]}
        </>
      ) : (
        parts[0]
      )}
      {hover ? (
        <Button
          type="button"
          size="xs"
          variant="secondary"
          className="absolute right-0 top-0 opacity-0 group-hover:opacity-100"
          onClick={() => {
            void navigator.clipboard.writeText(`${line.timestamp} [${line.severity}] ${line.text}`);
            toast.message("Ligne copiée");
          }}
        >
          <Clipboard className="size-3" />
        </Button>
      ) : null}
    </div>
  );
}

function ChartBlock({
  title,
  data,
  dataKey,
  color,
  range,
  onRangeChange,
  chartRef,
  onExport,
  overlay,
}: {
  title: string;
  data: { t: string; v: number }[];
  dataKey: string;
  color: string;
  range: TimeRangeKey;
  onRangeChange: (r: TimeRangeKey) => void;
  chartRef: (el: HTMLDivElement | null) => void;
  onExport: () => void;
  overlay: { start: string; end: string } | null;
}) {
  const overlaySpan = useMemo(() => {
    if (!overlay || !data.length) return null;
    const t0 = new Date(overlay.start).getTime();
    const t1 = new Date(overlay.end).getTime();
    const inWin = data.filter((p) => {
      const t = new Date(p.t).getTime();
      return t >= t0 && t <= t1;
    });
    if (inWin.length < 2) return null;
    return { x1: inWin[0].t, x2: inWin[inWin.length - 1].t };
  }, [overlay, data]);
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={range} onValueChange={(v) => onRangeChange(v as TimeRangeKey)}>
            <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {(["30m", "1h", "6h", "24h", "7d"] as const).map((r) => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="button" size="sm" variant="outline" onClick={onExport}>PNG</Button>
        </div>
      </CardHeader>
      <CardContent>
        <div ref={chartRef} className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleString()} minTickGap={32} />
              <YAxis />
              <Tooltip />
              {overlaySpan ? (
                <ReferenceArea
                  x1={overlaySpan.x1}
                  x2={overlaySpan.x2}
                  strokeOpacity={0}
                  fill="#f472b6"
                  fillOpacity={0.2}
                />
              ) : null}
              <Line type="monotone" dataKey={dataKey} stroke={color} dot={false} isAnimationActive={false} />
              <Brush dataKey="t" height={20} travellerWidth={8} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function AlertEditor({
  rules,
  onChange,
}: {
  rules: AlertRuleStored[];
  onChange: (r: AlertRuleStored[]) => void;
}) {
  const add = () => {
    onChange([
      ...rules,
      {
        id: crypto.randomUUID(),
        metric: "p99_ms",
        operator: "gt",
        threshold: 2000,
      },
    ]);
  };
  return (
    <div className="space-y-3">
      {rules.map((r, i) => (
        <div key={r.id} className="flex flex-wrap items-end gap-2">
          <Select
            value={r.metric}
            onValueChange={(v) => {
              const next = [...rules];
              next[i] = { ...r, metric: v as AlertRuleStored["metric"] };
              onChange(next);
            }}
          >
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="p99_ms">p99 ms</SelectItem>
              <SelectItem value="p95_ms">p95 ms</SelectItem>
              <SelectItem value="error_5xx_pct">5xx %</SelectItem>
              <SelectItem value="error_4xx_pct">4xx %</SelectItem>
              <SelectItem value="instances">Instances</SelectItem>
              <SelectItem value="rps">RPS</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={r.operator}
            onValueChange={(v) => {
              const next = [...rules];
              next[i] = { ...r, operator: v as AlertRuleStored["operator"] };
              onChange(next);
            }}
          >
            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="gt">&gt;</SelectItem>
              <SelectItem value="lt">&lt;</SelectItem>
            </SelectContent>
          </Select>
          <Input
            type="number"
            className="w-32"
            value={r.threshold}
            onChange={(e) => {
              const next = [...rules];
              next[i] = { ...r, threshold: Number(e.target.value) };
              onChange(next);
            }}
          />
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(rules.filter((_, j) => j !== i))}>Supprimer</Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add}>Ajouter une règle</Button>
    </div>
  );
}
