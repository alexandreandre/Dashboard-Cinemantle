import type { Metadata } from "next";
import { PuzzlesCandidatesView } from "@/components/puzzles/puzzles-candidates-view";

export const metadata: Metadata = {
  title: "Candidats puzzles — Cinemantle Command Center",
  description: "File et planning des prochains titres puzzle.",
};

export default function PuzzlesCandidatesPage() {
  return <PuzzlesCandidatesView />;
}
