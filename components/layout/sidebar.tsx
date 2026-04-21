"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clapperboard,
  Coins,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeft,
  Radio,
  Settings,
  Share2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useShell } from "@/components/layout/shell-context";

const NAV = [
  { href: "/today", label: "Today", icon: Radio },
  { href: "/players", label: "Joueurs", icon: Users },
  { href: "/puzzles", label: "Puzzles", icon: Clapperboard },
  { href: "/revenue", label: "Revenus", icon: Coins },
  { href: "/community", label: "Communauté", icon: Share2 },
  { href: "/system", label: "Système", icon: LayoutDashboard },
  { href: "/settings", label: "Réglages", icon: Settings },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar } = useShell();

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-[width] duration-150 ease-out",
        sidebarCollapsed ? "w-14" : "w-60",
      )}
    >
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-border px-3",
          sidebarCollapsed ? "justify-center" : "gap-2",
        )}
      >
        {!sidebarCollapsed ? (
          <Link
            href="/today"
            className="font-display text-lg tracking-tight text-sidebar-foreground"
          >
            Cinemantle
          </Link>
        ) : (
          <Link
            href="/today"
            className="font-display text-lg leading-none text-sidebar-foreground"
            title="Cinemantle Command Center"
          >
            C
          </Link>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 p-2">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              title={sidebarCollapsed ? label : undefined}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors duration-150 ease-out",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                sidebarCollapsed && "justify-center px-0",
              )}
            >
              <Icon className="size-4 shrink-0 opacity-90" aria-hidden />
              {!sidebarCollapsed ? <span>{label}</span> : null}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            "w-full justify-start gap-2 text-muted-foreground hover:text-foreground",
            sidebarCollapsed && "justify-center px-0",
          )}
          onClick={toggleSidebar}
          aria-expanded={!sidebarCollapsed}
          aria-label={sidebarCollapsed ? "Déplier la barre latérale" : "Replier la barre latérale"}
        >
          {sidebarCollapsed ? (
            <PanelLeft className="size-4 shrink-0" />
          ) : (
            <PanelLeftClose className="size-4 shrink-0" />
          )}
          {!sidebarCollapsed ? <span className="text-xs">Réduire</span> : null}
        </Button>
        {!sidebarCollapsed ? (
          <p className="mt-2 px-1 text-[10px] leading-snug text-muted-foreground">
            <kbd className="rounded border border-border bg-muted px-1 font-mono">⌘K</kbd>{" "}
            commande
          </p>
        ) : null}
      </div>
    </aside>
  );
}
