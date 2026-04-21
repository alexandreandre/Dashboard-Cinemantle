"use client";

import { ThemeProvider } from "next-themes";
import { SWRConfig } from "swr";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

async function defaultFetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || res.statusText);
  }
  return res.json() as Promise<T>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <SWRConfig
        value={{
          fetcher: defaultFetcher,
          revalidateOnFocus: false,
          shouldRetryOnError: false,
          /**
           * Coalesce les appels identiques émis à moins de 5 s d'intervalle :
           * évite les rafales de /api/system/metrics qu'on voyait dans les logs.
           */
          dedupingInterval: 5000,
          /** Pas de refetch à chaque reconnexion réseau (trop agressif). */
          revalidateOnReconnect: false,
          /** Conserve l'ancienne donnée pendant qu'on refetch → zéro flash. */
          keepPreviousData: true,
        }}
      >
        <TooltipProvider>
          {children}
          <Toaster richColors position="top-center" />
        </TooltipProvider>
      </SWRConfig>
    </ThemeProvider>
  );
}
