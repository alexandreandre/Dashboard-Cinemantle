"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/players", label: "Vue d’ensemble" },
  { href: "/players/retention", label: "Rétention" },
  { href: "/players/streaks", label: "Streaks" },
  { href: "/players/funnel", label: "Funnel" },
  { href: "/players/segments", label: "Segments" },
] as const;

export function PlayersSubNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Sections joueurs"
      className="flex flex-wrap gap-1 border-b border-border pb-3"
    >
      {LINKS.map(({ href, label }) => {
        const isRoot = href === "/players";
        const rootActive = pathname === "/players";
        const activeResolved = isRoot
          ? rootActive
          : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm transition-colors duration-150 ease-out",
              activeResolved
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
