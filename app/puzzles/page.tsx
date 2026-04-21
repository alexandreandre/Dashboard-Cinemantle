import type { Metadata } from "next";
import { PuzzlesOverview } from "@/components/puzzles/puzzles-overview";

export const metadata: Metadata = {
  title: "Puzzles — Cinemantle Command Center",
  description: "Heatmap difficulté, archive et intelligence puzzle.",
};

export default function PuzzlesPage() {
  return <PuzzlesOverview />;
}
