import type { Metadata } from "next";
import { PuzzlesArchiveView } from "@/components/puzzles/puzzles-archive-view";

export const metadata: Metadata = {
  title: "Archive puzzles — Cinemantle Command Center",
  description: "Calendrier et liste des puzzles par année.",
};

export default function PuzzlesArchivePage() {
  return <PuzzlesArchiveView />;
}
