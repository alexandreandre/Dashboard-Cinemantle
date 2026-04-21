import type { Metadata } from "next";
import { PlayersOverview } from "@/components/players/players-overview";

export const metadata: Metadata = {
  title: "Joueurs — Cinemantle Command Center",
  description: "DAU, WAU, MAU, stickiness, nouveaux utilisateurs et churn.",
};

export default function PlayersPage() {
  return <PlayersOverview />;
}
