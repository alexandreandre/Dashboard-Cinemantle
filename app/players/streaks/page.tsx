import type { Metadata } from "next";
import { PlayersStreaksView } from "@/components/players/players-streaks-view";

export const metadata: Metadata = {
  title: "Streaks — Joueurs",
  description: "Distribution des séries et top 100 anonymisé.",
};

export default function PlayersStreaksPage() {
  return <PlayersStreaksView />;
}
