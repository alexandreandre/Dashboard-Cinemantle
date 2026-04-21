import type {
  Insight,
  TodayAttemptsData,
  TodayFirstGuessesData,
  TodayLiveData,
} from "@/types/today-api";

function buildHourlyCurve(): { hour: number; count: number }[] {
  const out: { hour: number; count: number }[] = [];
  for (let h = 0; h < 24; h += 1) {
    const base = 120 + Math.round(90 * Math.sin(((h - 6) / 24) * Math.PI * 2));
    const noise = (h % 7) * 8;
    out.push({ hour: h, count: Math.max(20, base + noise) });
  }
  return out;
}

export function mockTodayLive(): TodayLiveData {
  const attemptsByHour = buildHourlyCurve();
  const peak = attemptsByHour.reduce(
    (best, p) => (p.count > best.count ? p : best),
    attemptsByHour[0] ?? { hour: 12, count: 0 },
  );

  const countries = ["FR", "US", "GB", "DE", "CA"];
  const values = countries.map((_, ri) =>
    attemptsByHour.map((_, hi) => {
      const base = Math.round(attemptsByHour[hi]?.count ?? 0);
      const factor = [0.35, 0.28, 0.15, 0.12, 0.1][ri] ?? 0.1;
      return Math.max(0, Math.round(base * factor * (0.85 + ri * 0.04 + (hi % 5) * 0.02)));
    }),
  );

  return {
    onlinePlayers: 128 + Math.floor(Math.random() * 42),
    attemptsToday: 8420 + Math.floor(Math.random() * 400),
    resolutionRatePct: 41.2 + (Math.random() - 0.5) * 2,
    medianAttempts: 14,
    attemptsByHour,
    predictedPeakHour: peak.hour,
    heatmap: { countries, values },
  };
}

export function mockTodayAttempts(): TodayAttemptsData {
  const labels = [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6–10",
    "11–15",
    "16–20",
    "21–30",
    "31–50",
    "50+",
  ];
  const counts = [120, 210, 180, 140, 95, 260, 110, 70, 55, 38, 22];
  return {
    buckets: labels.map((label, i) => ({ label, count: counts[i] ?? 0 })),
    median: 14,
    medianBucketLabel: "11-15",
  };
}

export function mockTodayFirstGuesses(): TodayFirstGuessesData {
  const titles = [
    "Inception",
    "Interstellar",
    "Parasite",
    "Blade Runner 2049",
    "Dune",
    "The Matrix",
    "Pulp Fiction",
    "The Dark Knight",
    "Spirited Away",
    "Arrival",
  ];
  return {
    items: titles.map((title, i) => ({
      rank: i + 1,
      title,
      count: Math.max(48, 420 - i * 38 - Math.floor(Math.random() * 10)),
    })),
  };
}

export function mockInsightsToday(): Insight[] {
  return [
    {
      severity: "info",
      title: "Pic d’activité attendu vers 20h",
      description:
        "La courbe des tentatives suit la semaine type : affluence en hausse en fin de journée Europe.",
      metric: { value: 20, delta: 0 },
    },
    {
      severity: "success",
      title: "Taux de résolution au-dessus de la cible",
      description:
        "Le taux du jour dépasse la moyenne glissante sur 30 jours d’environ 2 points.",
      metric: { value: 41.2, delta: 2.1 },
      action: { label: "Voir joueurs", href: "/players" },
    },
  ];
}
