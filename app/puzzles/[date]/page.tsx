import type { Metadata } from "next";
import { PuzzleDetailView } from "@/components/puzzles/puzzle-detail-view";

type PageProps = { params: { date: string } };

export function generateMetadata({ params }: PageProps): Metadata {
  return {
    title: `Puzzle ${params.date}`,
    description: `Fiche puzzle du ${params.date} : résolution, top guesses, courbe sémantique.`,
  };
}

export default function PuzzleDetailPage({ params }: PageProps) {
  return <PuzzleDetailView date={params.date} />;
}
