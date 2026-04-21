"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Command } from "cmdk";
import { toast } from "sonner";
import {
  Clapperboard,
  Coins,
  LayoutDashboard,
  Moon,
  Radio,
  RefreshCw,
  Settings,
  Share2,
  Sun,
  Table2,
  Users,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useShell } from "@/components/layout/shell-context";

const NAV: { href: string; label: string; icon: typeof Radio }[] = [
  { href: "/today", label: "Today", icon: Radio },
  { href: "/players", label: "Joueurs", icon: Users },
  { href: "/puzzles", label: "Puzzles", icon: Clapperboard },
  { href: "/revenue", label: "Revenus", icon: Coins },
  { href: "/community", label: "Communauté", icon: Share2 },
  { href: "/system", label: "Système (Cloud Run)", icon: LayoutDashboard },
  { href: "/settings", label: "Réglages", icon: Settings },
];

export function CommandPalette() {
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { commandOpen, setCommandOpen } = useShell();
  const [search, setSearch] = useState("");

  const close = useCallback(() => {
    setCommandOpen(false);
    setSearch("");
  }, [setCommandOpen]);

  const go = useCallback(
    (href: string) => {
      router.push(href);
      close();
    },
    [router, close],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setCommandOpen]);

  useEffect(() => {
    if (!commandOpen) setSearch("");
  }, [commandOpen]);

  const toggleTheme = useCallback(() => {
    const next = isDark ? "light" : "dark";
    setTheme(next);
    toast.message(`Thème : ${next}`);
    close();
  }, [isDark, setTheme, close]);

  const exportCsv = useCallback(() => {
    window.open("/api/system/export/csv", "_blank", "noopener,noreferrer");
    close();
  }, [close]);

  const refreshHint = useCallback(() => {
    toast.message("Rafraîchir les données depuis la page concernée (ex. Système).");
    close();
  }, [close]);

  const dateMatch = useMemo(
    () => search.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? null,
    [search],
  );
  const looksLikeDate = /\d{4}-\d{2}-\d{2}/.test(search);

  return (
    <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogContent
        showCloseButton={false}
        className="max-w-lg gap-0 overflow-hidden border-border p-0 sm:max-w-lg"
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">Palette de commandes</DialogTitle>
        <Command
          className="bg-popover text-popover-foreground"
          label="Commandes"
          shouldFilter={!looksLikeDate}
        >
          <div className="border-b border-border px-3 py-2">
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder="Naviguer, thème, export…"
              className={cn(
                "w-full border-0 bg-transparent py-2 text-sm outline-none",
                "placeholder:text-muted-foreground",
              )}
            />
          </div>
          <Command.List className="max-h-[min(60vh,320px)] overflow-y-auto p-2">
            <Command.Empty className="px-2 py-6 text-center text-sm text-muted-foreground">
              Aucun résultat.
            </Command.Empty>

            <Command.Group
              heading="Navigation"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-muted-foreground"
            >
              {NAV.map(({ href, label, icon: Icon }) => (
                <Command.Item
                  key={href}
                  value={`${label} ${href}`}
                  onSelect={() => go(href)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm aria-selected:bg-muted"
                >
                  <Icon className="size-4 shrink-0 opacity-80" />
                  {label}
                </Command.Item>
              ))}
            </Command.Group>

            {dateMatch ? (
              <Command.Group
                heading="Puzzle"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                <Command.Item
                  value={`puzzle-date-${dateMatch}`}
                  onSelect={() => go(`/puzzles/${dateMatch}`)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm aria-selected:bg-muted"
                >
                  <Table2 className="size-4 shrink-0 opacity-80" />
                  Ouvrir le puzzle {dateMatch}
                </Command.Item>
              </Command.Group>
            ) : null}

            <Command.Group
              heading="Actions"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-muted-foreground"
            >
              <Command.Item
                value="refresh-data"
                onSelect={refreshHint}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm aria-selected:bg-muted"
              >
                <RefreshCw className="size-4 shrink-0 opacity-80" />
                Rafraîchir les données
              </Command.Item>
              <Command.Item
                value="toggle-theme"
                onSelect={toggleTheme}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm aria-selected:bg-muted"
              >
                {isDark ? (
                  <Sun className="size-4 shrink-0 opacity-80" />
                ) : (
                  <Moon className="size-4 shrink-0 opacity-80" />
                )}
                Basculer le thème
              </Command.Item>
              <Command.Item
                value="export-csv-today"
                onSelect={exportCsv}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm aria-selected:bg-muted"
              >
                <Table2 className="size-4 shrink-0 opacity-80" />
                Exporter CSV (24 h) — Cloud Run
              </Command.Item>
            </Command.Group>
          </Command.List>
          <p className="border-t border-border px-3 py-2 text-[10px] text-muted-foreground">
            <kbd className="font-mono">Esc</kbd> fermer ·{" "}
            <kbd className="font-mono">⌘K</kbd> ouvrir
          </p>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
