"use client";

import { useCallback, useEffect, useState } from "react";

const LS_POLL = "cr-dash-poll-ms";
const LS_SVC = "cr-dash-service";
const LS_REG = "cr-dash-region";
const LS_LAYOUT = "cr-dash-layout";

export function useDashboardPrefs() {
  const [pollMs, setPollMs] = useState(15_000);
  const [serviceOverride, setServiceOverride] = useState("");
  const [regionOverride, setRegionOverride] = useState("");
  const [compactLayout, setCompactLayout] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const p = window.localStorage.getItem(LS_POLL);
    if (p) {
      const n = Number(p);
      if (n === 5000 || n === 10000 || n === 15000 || n === 30000) setPollMs(n);
    }
    setServiceOverride(window.localStorage.getItem(LS_SVC) ?? "");
    setRegionOverride(window.localStorage.getItem(LS_REG) ?? "");
    setCompactLayout(window.localStorage.getItem(LS_LAYOUT) === "compact");
  }, []);

  const persistPoll = useCallback((v: number) => {
    setPollMs(v);
    window.localStorage.setItem(LS_POLL, String(v));
  }, []);

  const persistService = useCallback((v: string) => {
    setServiceOverride(v);
    window.localStorage.setItem(LS_SVC, v);
  }, []);

  const persistRegion = useCallback((v: string) => {
    setRegionOverride(v);
    window.localStorage.setItem(LS_REG, v);
  }, []);

  const persistLayout = useCallback((compact: boolean) => {
    setCompactLayout(compact);
    window.localStorage.setItem(LS_LAYOUT, compact ? "compact" : "grid");
  }, []);

  const ctxQuery = useCallback(() => {
    const p = new URLSearchParams();
    if (serviceOverride.trim()) p.set("service", serviceOverride.trim());
    if (regionOverride.trim()) p.set("region", regionOverride.trim());
    const s = p.toString();
    return s ? `?${s}` : "";
  }, [serviceOverride, regionOverride]);

  return {
    pollMs,
    persistPoll,
    serviceOverride,
    persistService,
    regionOverride,
    persistRegion,
    compactLayout,
    persistLayout,
    ctxQuery,
  };
}
