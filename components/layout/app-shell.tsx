"use client";

import { usePathname } from "next/navigation";
import { ShellProvider } from "@/components/layout/shell-context";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";

function ShellFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const legacySystem = pathname.startsWith("/system");

  return (
    <>
      {legacySystem ? (
        <div className="min-h-[100dvh] bg-background">{children}</div>
      ) : (
        <div className="flex h-[100dvh] min-h-0 w-full flex-col overflow-hidden bg-background md:h-screen">
          <div className="flex min-h-0 flex-1">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <Topbar />
              <main className="min-h-0 flex-1 overflow-auto">
                <div className="mx-auto max-w-screen-2xl px-4 py-4 sm:px-6 sm:py-6">
                  {children}
                </div>
              </main>
            </div>
          </div>
        </div>
      )}
      <CommandPalette />
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ShellProvider>
      <ShellFrame>{children}</ShellFrame>
    </ShellProvider>
  );
}
