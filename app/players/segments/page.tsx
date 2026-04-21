import type { Metadata } from "next";
import { PlayersSegmentsView } from "@/components/players/players-segments-view";

export const metadata: Metadata = {
  title: "Segments — Joueurs",
  description: "Casual, hardcore, explorer : parts et comparatif.",
};

export default function PlayersSegmentsPage() {
  return <PlayersSegmentsView />;
}
