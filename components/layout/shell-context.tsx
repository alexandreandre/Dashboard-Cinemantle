"use client";

import type { Dispatch, SetStateAction } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type ShellContextValue = {
  commandOpen: boolean;
  setCommandOpen: Dispatch<SetStateAction<boolean>>;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
};

const ShellContext = createContext<ShellContextValue | null>(null);

const LS_SIDEBAR = "ccc-sidebar-collapsed";

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [commandOpen, setCommandOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(false);

  useEffect(() => {
    setSidebarCollapsedState(readInitialSidebarCollapsed());
  }, []);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LS_SIDEBAR, collapsed ? "1" : "0");
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsedState((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_SIDEBAR, next ? "1" : "0");
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      commandOpen,
      setCommandOpen,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebar,
    }),
    [commandOpen, sidebarCollapsed, setSidebarCollapsed, toggleSidebar],
  );

  return (
    <ShellContext.Provider value={value}>{children}</ShellContext.Provider>
  );
}

export function useShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) {
    throw new Error("useShell doit être utilisé sous ShellProvider");
  }
  return ctx;
}

function readInitialSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(LS_SIDEBAR) === "1";
}
