import { ComingSoon } from "@/components/layout/coming-soon";

type PageProps = { params: { date: string } };

export default function PuzzleDetailPage({ params }: PageProps) {
  return <ComingSoon title={`Puzzle du ${params.date}`} />;
}
