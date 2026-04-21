import type { Metadata } from "next";
import { TodayDashboard } from "@/components/today/today-dashboard";

export const metadata: Metadata = {
  title: "Today — Cinemantle Command Center",
  description: "Cockpit live : volumétrie, distribution, pays et signaux du jour.",
};

export default function TodayPage() {
  return <TodayDashboard />;
}
