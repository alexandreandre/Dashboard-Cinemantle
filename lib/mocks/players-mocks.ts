import type {
  PlayersFunnelData,
  PlayersOverviewData,
  PlayersRetentionData,
  PlayersSegmentsData,
  PlayersStreaksData,
} from "@/types/players-api";

export function mockPlayersOverview(): PlayersOverviewData {
  return {
    dau: 1842,
    wau: 12400,
    mau: 48200,
    stickinessPct: 3.82,
    newUsers24h: 286,
    returningRatePct: 58.4,
    avgSessionMinutes: 4.6,
    churnD7Pct: 17.2,
    deltas: {
      dau: 3.1,
      wau: 1.4,
      mau: 0.9,
      stickinessPct: 0.12,
      newUsers24h: -2.0,
      returningRatePct: 0.8,
      avgSessionMinutes: -1.5,
      churnD7Pct: -0.4,
    },
  };
}

export function mockPlayersRetention(): PlayersRetentionData {
  const cohorts: PlayersRetentionData["cohorts"] = [];
  for (let w = 0; w < 8; w += 1) {
    const cells: (number | null)[] = [];
    const maxD = Math.min(30, 22 + w);
    for (let d = 0; d <= 30; d += 1) {
      if (d > maxD) {
        cells.push(null);
      } else if (d === 0) {
        cells.push(100);
      } else {
        const base = 100 * Math.exp(-d / (18 - w * 0.8));
        cells.push(Math.round(Math.min(100, Math.max(0, base + (d % 4) - 1.5))));
      }
    }
    const weekNum = 14 - w;
    cohorts.push({
      cohortLabel: `Sem. ${weekNum} · 2026`,
      cells,
    });
  }
  return { cohorts };
}

export function mockPlayersStreaks(): PlayersStreaksData {
  const labels = ["1", "2–3", "4–7", "8–14", "15–30", "31+"];
  const counts = [4200, 2100, 980, 410, 120, 55];
  const leaderboard: PlayersStreaksData["leaderboard"] = [];
  for (let i = 0; i < 100; i += 1) {
    const id = 9000 + ((i * 7919) % 9000);
    leaderboard.push({
      rank: i + 1,
      displayName: `Player #${id}`,
      streak: Math.max(3, 420 - i * 3 - (i % 5)),
    });
  }
  return {
    distribution: labels.map((label, i) => ({ label, count: counts[i] ?? 0 })),
    leaderboard,
  };
}

export function mockPlayersFunnel(): PlayersFunnelData {
  return {
    steps: [
      { id: "visit", label: "Visite", count: 24000 },
      { id: "first_guess", label: "Premier essai", count: 18200 },
      { id: "five_plus", label: "5+ essais", count: 12400 },
      { id: "solved", label: "Résolu", count: 9100 },
      { id: "shared", label: "Partagé", count: 2100 },
    ],
  };
}

export function mockPlayersSegments(): PlayersSegmentsData {
  return {
    slices: [
      { key: "casual", label: "Casual", count: 28000 },
      { key: "hardcore", label: "Hardcore", count: 9200 },
      { key: "explorer", label: "Explorer", count: 11000 },
    ],
    comparison: [
      { metric: "Sessions / sem.", casual: 2.1, hardcore: 6.8, explorer: 4.2 },
      { metric: "Tentatives / puzzle", casual: 9.4, hardcore: 22.1, explorer: 15.6 },
      { metric: "Rétention D7 %", casual: 38, hardcore: 71, explorer: 55 },
      { metric: "Partages / user", casual: 0.04, hardcore: 0.31, explorer: 0.18 },
    ],
  };
}
