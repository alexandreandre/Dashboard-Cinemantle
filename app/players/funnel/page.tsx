import type { Metadata } from "next";
import { PlayersFunnelView } from "@/components/players/players-funnel-view";

export const metadata: Metadata = {
  title: "Funnel — Joueurs",
  description: "Entonnoir visite → partage.",
};

export default function PlayersFunnelPage() {
  return <PlayersFunnelView />;
}
