"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useShell } from "@/components/layout/shell-context";

const LABELS: Record<string, string> = {
  today: "Today",
  players: "Joueurs",
  puzzles: "Puzzles",
  revenue: "Revenus",
  community: "Communauté",
  system: "Système",
  settings: "Réglages",
  retention: "Rétention",
  streaks: "Streaks",
  funnel: "Funnel",
  segments: "Segments",
  archive: "Archive",
  candidates: "Candidats",
  simulator: "Simulateur",
  geo: "Géo",
  shares: "Partages",
};

function segmentLabel(seg: string): string {
  return LABELS[seg] ?? seg.replace(/-/g, " ");
}

export function Topbar() {
  const pathname = usePathname();
  const { setCommandOpen } = useShell();

  const parts = pathname.split("/").filter(Boolean);
  const crumbs: { href: string; label: string }[] = [
    { href: "/today", label: "Command Center" },
  ];
  let acc = "";
  for (const seg of parts) {
    acc += `/${seg}`;
    crumbs.push({ href: acc, label: segmentLabel(seg) });
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4">
      <nav aria-label="Fil d’Ariane" className="flex min-w-0 items-center gap-1 text-sm">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <span key={c.href} className="flex min-w-0 items-center gap-1">
              {i > 0 ? (
                <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              ) : null}
              {last ? (
                <span
                  className="truncate font-medium text-foreground tabular-nums"
                  title={c.label}
                >
                  {c.label}
                </span>
              ) : (
                <Link
                  href={c.href}
                  className="truncate text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
                >
                  {c.label}
                </Link>
              )}
            </span>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            "hidden h-8 gap-2 border-border font-mono text-xs text-muted-foreground sm:inline-flex",
          )}
          onClick={() => setCommandOpen(true)}
        >
          <Search className="size-3.5" aria-hidden />
          Recherche
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px]">⌘K</kbd>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 border-border sm:hidden"
          onClick={() => setCommandOpen(true)}
          aria-label="Ouvrir la palette de commandes"
        >
          <Search className="size-4" />
        </Button>
        <div
          className="size-8 shrink-0 rounded-full border border-border bg-muted"
          title="Profil"
          aria-hidden
        />
      </div>
    </header>
  );
}
