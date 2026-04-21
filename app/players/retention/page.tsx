import type { Metadata } from "next";
import { PlayersRetentionView } from "@/components/players/players-retention-view";

export const metadata: Metadata = {
  title: "Rétention — Joueurs",
  description: "Grille de rétention par cohorte hebdomadaire (D0–D30).",
};

export default function PlayersRetentionPage() {
  return <PlayersRetentionView />;
}
